// Verificación de interfaz con respuestas simuladas: no accede a la base de datos.
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const origen = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
const salida = path.resolve(process.argv[2] || '../pruebas/auditoria-ui')
const perfil = await mkdtemp(path.join(tmpdir(), 'zion-auditoria-ui-'))
const ejecutable = process.env.CHROME_PATH || path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1243/chrome-win64/chrome.exe')
const navegador = spawn(ejecutable, ['--headless', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' })
const esperar = ms => new Promise(resolve => setTimeout(resolve, ms))
const pendientes = new Map()
const resultados = []
const errores = []
let socket
let secuencia = 0
let errorArranque
navegador.on('error', error => { errorArranque = error })

try {
  await mkdir(salida, { recursive: true })
  let puerto
  for (let i = 0; i < 80; i++) {
    if (errorArranque) throw errorArranque
    try { puerto = (await readFile(path.join(perfil, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break } catch { await esperar(100) }
  }
  assert.ok(puerto, 'Chromium debe iniciar')
  const destinos = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()
  socket = new WebSocket(destinos.find(destino => destino.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  socket.addEventListener('message', evento => {
    const mensaje = JSON.parse(evento.data)
    if (mensaje.method === 'Runtime.exceptionThrown') errores.push(mensaje.params.exceptionDetails.text)
    const pendiente = pendientes.get(mensaje.id)
    if (!pendiente) return
    pendientes.delete(mensaje.id)
    clearTimeout(pendiente.timeout)
    if (mensaje.error) pendiente.reject(new Error(mensaje.error.message))
    else pendiente.resolve(mensaje.result)
  })
  const enviar = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++secuencia
    const timeout = setTimeout(() => { pendientes.delete(id); reject(new Error(`Tiempo agotado: ${method}`)) }, 15000)
    pendientes.set(id, { resolve, reject, timeout })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluar = async expression => {
    const respuesta = await enviar('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (respuesta.exceptionDetails) throw new Error(respuesta.exceptionDetails.exception?.description || respuesta.exceptionDetails.text)
    return respuesta.result.value
  }
  const hasta = async expresion => {
    for (let i = 0; i < 100; i++) {
      if (await evaluar(expresion)) return
      await esperar(100)
    }
    throw new Error(`No se cumplió: ${expresion}`)
  }
  const capturar = async nombre => {
    const captura = await enviar('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    await writeFile(path.join(salida, nombre), Buffer.from(captura.data, 'base64'))
  }
  await enviar('Page.enable')
  await enviar('Runtime.enable')
  await enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await enviar('Page.addScriptToEvaluateOnNewDocument', { source: `
    const usuario = { id: 'revision-ui', nombreUsuario: 'Revision UI', correo: null, roles: ['propietario'], permisos: ['inventario.gestionar', 'clientes.gestionar', 'ordenes.gestionar', 'administracion.gestionar', 'reportes.ver', 'ventas.gestionar'] };
    sessionStorage.clear();
    if (location.hash === '#inventario') {
      sessionStorage.setItem('zion_token', 'sesion-simulada-sin-acceso-real');
      sessionStorage.setItem('zion_usuario', JSON.stringify(usuario));
    }
    window.solicitudesPrueba = [];
    const fetchOriginal = window.fetch.bind(window);
    window.fetch = async (entrada, opciones = {}) => {
      const url = new URL(typeof entrada === 'string' ? entrada : entrada.url, location.href);
      if (url.origin === location.origin && !url.pathname.startsWith('/autenticacion/')) return fetchOriginal(entrada, opciones);
      window.solicitudesPrueba.push({ ruta: url.pathname, metodo: opciones.method || 'GET' });
      let dato = [];
      if (url.pathname === '/autenticacion/sesion') dato = { usuario };
      if (url.pathname === '/autenticacion/estado') dato = { requiereConfiguracion: location.search.includes('configuracion') };
      if (url.pathname === '/autenticacion/captcha') dato = { id: 'prueba', pregunta: '2 + 3', expiraEnSegundos: 300 };
      if (url.pathname === '/autenticacion/recuperacion') dato = { mensaje: 'Código enviado para esta prueba de interfaz.' };
      if (url.pathname === '/reportes/mensual') dato = {
        mes: '2026-12', generadoEn: '2026-12-08T12:00:00Z',
        totales: { ingresos: 0, costos: 0, comisiones: 0, gananciaBruta: 0, resultadoNeto: 0, operaciones: 0 },
        reparaciones: { cantidad: 0, ingresos: 0, costos: 0, comisiones: 0, resultadoNeto: 0 },
        inventario: { cantidad: 0, ingresos: 0, costos: 0, resultadoNeto: 0 }, serieDiaria: []
      };
      if (url.pathname === '/bitacora-accesos') dato = {
        registros: [], paginacion: { pagina: 1, limite: 25, total: 0, totalPaginas: 1 }
      };
      return new Response(JSON.stringify(dato), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
  ` })
  const medidas = async (width, height) => {
    await enviar('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
    await esperar(120)
  }
  await medidas(390, 844)
  await enviar('Page.navigate', { url: `${origen}/#inventario` })
  await hasta('document.querySelectorAll(".sales-rail nav button").length === 9')
  const modulos = await evaluar('Array.from(document.querySelectorAll(".sales-rail nav button"), b => b.textContent.trim())')
  for (const [width, height] of [[320, 740], [375, 812], [390, 844], [768, 1024], [1024, 768], [844, 390]]) {
    await medidas(width, height)
    for (const modulo of modulos) {
      await evaluar(`Array.from(document.querySelectorAll('.sales-rail nav button')).find(b => b.textContent.trim() === ${JSON.stringify(modulo)}).click()`)
      await hasta(`document.querySelector('.sales-rail [aria-current="page"]')?.textContent.trim() === ${JSON.stringify(modulo)}`)
      await esperar(120)
      const metricas = await evaluar(`(() => {
        const nav = document.querySelector('.sales-rail nav');
        const rect = nav.getBoundingClientRect();
        const botones = Array.from(nav.querySelectorAll('button'));
        const activo = nav.querySelector('[aria-current="page"]').getBoundingClientRect();
        return { pagina: document.documentElement.scrollWidth, ancho: innerWidth,
          mismaFila: botones.every(b => Math.abs(b.getBoundingClientRect().top - activo.top) < 1),
          tactil: botones.every(b => b.clientWidth >= 44 && b.clientHeight >= 44),
          activoVisible: activo.left >= rect.left - 1 && activo.right <= rect.right + 1 && activo.bottom <= innerHeight,
          sinFilasOcultas: nav.scrollHeight <= nav.clientHeight + 1 };
      })()`)
      assert.ok(metricas.pagina <= metricas.ancho, `${modulo} ${width}: desbordamiento ${JSON.stringify(metricas)}`)
      assert.ok(metricas.tactil && metricas.activoVisible, `${modulo} ${width}: controles visibles ${JSON.stringify(metricas)}`)
      if (width <= 860) assert.ok(metricas.mismaFila && metricas.sinFilasOcultas, `${modulo} ${width}: fila única ${JSON.stringify(metricas)}`)
      resultados.push({ modulo, width, height, ...metricas })
      if (width === 390 && ['Celulares', 'Pantallas'].includes(modulo)) await capturar(`${modulo.toLowerCase()}-390.png`)
    }
  }
  // Ampliación de texto del menú y recorrido mediante teclado con desplazamiento nativo.
  await medidas(375, 812)
  await evaluar(`document.head.insertAdjacentHTML('beforeend', '<style id="texto-prueba">.sales-rail nav button { font-size: 24px !important; }</style>')`)
  await esperar(150)
  await evaluar(`document.querySelector('.sales-rail nav button').focus()`)
  for (let i = 0; i < modulos.length; i++) {
    if (i) {
      await enviar('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
      await enviar('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
    }
    const foco = await evaluar(`(() => { const b = document.activeElement; const r = b.getBoundingClientRect(); const n = b.closest('nav')?.getBoundingClientRect(); return { texto: b.textContent, izquierda: r.left, derecha: r.right, inicio: n?.left, fin: n?.right, contenido: b.scrollWidth, ancho: b.clientWidth }; })()`)
    assert.ok(foco.izquierda >= foco.inicio - 1 && foco.derecha <= foco.fin + 1 && foco.contenido <= foco.ancho, `Foco visible con texto ampliado: ${JSON.stringify(foco)}`)
  }
  await capturar('navegacion-texto-ampliado.png')
  await evaluar(`document.querySelector('#texto-prueba').remove()`)
  await evaluar(`Array.from(document.querySelectorAll('.sales-rail nav button')).find(b => b.textContent.trim() === 'Usuarios').click()`)
  await hasta(`document.querySelector('.sales-rail [aria-current="page"]')?.textContent.trim() === 'Usuarios'`)
  await evaluar(`document.querySelector('.sales-top-actions button').click()`)
  await hasta('Boolean(document.querySelector(".new-password-field input"))')

  const verificarFortaleza = async escenario => {
    for (const [valor, nivel, valido] of [['aaaaaaaaaa', 'Débil', false], ['Taller2026', 'Intermedia', true], ['Taller2026!Ab', 'Fuerte', true], ['', 'Sin evaluar', false]]) {
      await evaluar(`document.querySelector('.new-password-field input').focus(); document.querySelector('.new-password-field input').select()`)
      if (valor) await enviar('Input.insertText', { text: valor })
      else {
        await enviar('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
        await enviar('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
      }
      await hasta(`document.querySelector('.password-strength-status strong')?.textContent === ${JSON.stringify(nivel)}`)
      assert.equal(await evaluar(`document.querySelector('.new-password-field input').checkValidity()`), valido, `${escenario}: ${nivel}`)
      resultados.push({ escenario, nivel, valido })
      if (nivel === 'Fuerte') await capturar(`fortaleza-${escenario}.png`)
    }
  }
  await verificarFortaleza('usuarios')
  await evaluar(`document.querySelector('input[name="nombreUsuario"]').value = 'prueba'; document.querySelector('.client-dialog form').requestSubmit()`)
  await hasta('document.querySelector(".new-password-field input").getAttribute("aria-invalid") === "true"')
  assert.equal(await evaluar(`window.solicitudesPrueba.filter(s => s.metodo === 'POST').length`), 0, 'Usuario inválido no debe enviarse')
  for (const escenario of ['configuracion', 'recuperacion']) {
    await enviar('Page.navigate', { url: `${origen}/?${escenario}#administracion` })
    if (escenario === 'recuperacion') {
      await hasta('Boolean(document.querySelector(".forgot"))')
      await evaluar(`document.querySelector('.forgot').click()`)
      await hasta('Boolean(document.querySelector("input[autocomplete=username]"))')
      await evaluar(`document.querySelector('input[name="usuario"]').value = 'revision'; document.querySelector('.login-form').requestSubmit()`)
    }
    await hasta('Boolean(document.querySelector(".new-password-field input"))')
    await verificarFortaleza(escenario)
  }
  assert.deepEqual(errores, [], 'Sin excepciones JavaScript')
  await writeFile(path.join(salida, 'resultado.json'), JSON.stringify({ tipo: 'Interfaz con API simulada; sin escrituras reales', resultados, errores }, null, 2))
  console.log(`Correcto: ${resultados.length} comprobaciones, teclado y texto ampliado. Evidencias: ${salida}`)
} finally {
  for (const pendiente of pendientes.values()) clearTimeout(pendiente.timeout)
  if (socket?.readyState === WebSocket.OPEN) socket.close()
  if (navegador.exitCode === null) navegador.kill()
}
