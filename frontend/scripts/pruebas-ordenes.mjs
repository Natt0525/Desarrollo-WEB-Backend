import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const puerto = process.env.CDP_PORT || '9222'
const salida = resolve(process.argv[2] || '../pruebas')
const origen = process.env.FRONTEND_URL || 'http://localhost:5173'
const api = process.env.API_URL || 'http://localhost:3000'

await mkdir(salida, { recursive: true })

class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url)
    this.siguienteId = 1
    this.pendientes = new Map()
  }

  async conectar() {
    await new Promise((resolveOpen, reject) => {
      this.ws.addEventListener('open', resolveOpen, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
    this.ws.addEventListener('message', (evento) => {
      const mensaje = JSON.parse(evento.data)
      if (!mensaje.id) return
      const pendiente = this.pendientes.get(mensaje.id)
      if (!pendiente) return
      this.pendientes.delete(mensaje.id)
      if (mensaje.error) pendiente.reject(new Error(`${mensaje.error.message}: ${JSON.stringify(mensaje.error.data ?? '')}`))
      else pendiente.resolve(mensaje.result)
    })
  }

  enviar(method, params = {}) {
    const id = this.siguienteId++
    return new Promise((resolveRequest, reject) => {
      this.pendientes.set(id, { resolve: resolveRequest, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async evaluar(expression) {
    const resultado = await this.enviar('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
    if (resultado.exceptionDetails) throw new Error(resultado.exceptionDetails.exception?.description || resultado.exceptionDetails.text)
    return resultado.result.value
  }

  async esperar(expression, tiempo = 15000) {
    const inicio = Date.now()
    while (Date.now() - inicio < tiempo) {
      if (await this.evaluar(`Boolean(${expression})`)) return
      await espera(250)
    }
    throw new Error(`Tiempo agotado esperando: ${expression}`)
  }

  async captura(nombre) {
    const resultado = await this.enviar('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false })
    await writeFile(resolve(salida, nombre), Buffer.from(resultado.data, 'base64'))
  }

  async cargarArchivo(selector, archivo) {
    const documento = await this.enviar('DOM.getDocument', { depth: -1, pierce: true })
    const nodo = await this.enviar('DOM.querySelector', { nodeId: documento.root.nodeId, selector })
    if (!nodo.nodeId) throw new Error(`No se encontró el archivo de entrada: ${selector}`)
    await this.enviar('DOM.setFileInputFiles', { nodeId: nodo.nodeId, files: [resolve(archivo)] })
  }

  cerrar() { this.ws.close() }
}

const espera = (ms) => new Promise((resolveWait) => setTimeout(resolveWait, ms))
const literal = (valor) => JSON.stringify(valor)

async function expresionApi(ruta, opciones = {}) {
  return `(() => {
    const token = localStorage.getItem('zion_token') || sessionStorage.getItem('zion_token');
    return fetch(${literal(`${api}${ruta}`)}, {
      ${opciones.method ? `method: ${literal(opciones.method)},` : ''}
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      ${opciones.body ? `body: JSON.stringify(${JSON.stringify(opciones.body)}),` : ''}
    }).then(async (respuesta) => {
      const cuerpo = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(cuerpo.message || 'HTTP ' + respuesta.status);
      return cuerpo;
    });
  })()`
}

function establecer(selector, valor) {
  return `(() => {
    const elemento = document.querySelector(${literal(selector)});
    if (!elemento) throw new Error('No existe ' + ${literal(selector)});
    const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(elemento), 'value');
    descriptor.set.call(elemento, ${literal(valor)});
    elemento.dispatchEvent(new Event('input', { bubbles: true }));
    elemento.dispatchEvent(new Event('change', { bubbles: true }));
  })()`
}

function clickTexto(texto, selector = 'button') {
  return `(() => {
    const elemento = Array.from(document.querySelectorAll(${literal(selector)})).find((item) => item.textContent.trim().includes(${literal(texto)}));
    if (!elemento) throw new Error('No se encontró el control: ' + ${literal(texto)});
    elemento.click();
  })()`
}

const paginas = await fetch(`http://127.0.0.1:${puerto}/json`).then((respuesta) => respuesta.json())
const pagina = paginas.find((item) => item.type === 'page')
if (!pagina) throw new Error('No hay una página disponible en el navegador de pruebas.')

const cdp = new Cdp(pagina.webSocketDebuggerUrl)
await cdp.conectar()
await cdp.enviar('Page.enable')
await cdp.enviar('Runtime.enable')
await cdp.enviar('DOM.enable')
await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.enviar('Page.navigate', { url: `${origen}/#inventario` })
await espera(3500)

let sesion = await cdp.evaluar(`(() => ({ token: Boolean(localStorage.getItem('zion_token') || sessionStorage.getItem('zion_token')), usuario: localStorage.getItem('zion_usuario') || sessionStorage.getItem('zion_usuario') }))()`)
if (process.env.E2E_CREDENTIALS) {
  const credenciales = JSON.parse(await readFile(process.env.E2E_CREDENTIALS, 'utf8'))
  const captcha = await fetch(`${api}/autenticacion/captcha`).then((respuesta) => respuesta.json())
  const numeros = captcha.pregunta.match(/(\d+)\s*\+\s*(\d+)/)
  if (!numeros) throw new Error('No se pudo resolver el CAPTCHA de prueba.')
  const login = await fetch(`${api}/autenticacion/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario: credenciales.nombreUsuario, contrasena: credenciales.contrasena, captchaId: captcha.id, captchaRespuesta: String(Number(numeros[1]) + Number(numeros[2])), recordar: true }),
  }).then(async (respuesta) => {
    const cuerpo = await respuesta.json()
    if (!respuesta.ok) throw new Error(cuerpo.message || `No se pudo iniciar la sesión de prueba (${respuesta.status}).`)
    return cuerpo
  })
  await cdp.evaluar(`(() => { localStorage.setItem('zion_token', ${literal(login.token)}); localStorage.setItem('zion_usuario', ${literal(JSON.stringify(login.usuario))}); location.href = ${literal(`${origen}/?prueba=${Date.now()}#inventario`)}; })()`)
  await espera(1500)
  sesion = { token: true, usuario: JSON.stringify(login.usuario) }
}
if (!sesion.token || !sesion.usuario) throw new Error('No existe una sesión administrativa disponible para la prueba.')
const usuario = JSON.parse(sesion.usuario)
if (!usuario.permisos?.includes('ordenes.gestionar')) throw new Error('La sesión disponible no tiene el permiso ordenes.gestionar.')
await cdp.esperar(`document.querySelector('.sales-rail nav')`, 20000)

const marcaPrueba = `PRUEBA-${Date.now().toString().slice(-7)}`
const cliente = await cdp.evaluar(await expresionApi('/clientes', { method: 'POST', body: { nombre: `Cliente ${marcaPrueba}`, telefono: '70000000', correo: '', direccion: 'Mostrador de pruebas', modeloCelular: 'Samsung Galaxy A54' } }))
const tecnico = await cdp.evaluar(await expresionApi('/tecnicos', { method: 'POST', body: { nombre: `Tecnico ${marcaPrueba}`, cargo: 'Tecnico de pruebas', especialidad: 'Hardware', turno: 'Prueba integral' } }))

await cdp.evaluar(`(() => { const boton = Array.from(document.querySelectorAll('.sales-rail nav button')).find((item) => /rdenes/i.test(item.textContent)); if (!boton) throw new Error('No se encontró el módulo Órdenes en la navegación.'); boton.click(); })()`)
await cdp.esperar(`document.querySelector('.orders-list')`)
await espera(800)
await cdp.captura('01-listado-inicial.png')

await cdp.evaluar(clickTexto('Nueva orden'))
await cdp.esperar(`document.querySelector('.orders-drawer form')`)
await cdp.evaluar(establecer('select[name="clienteCodigo"]', cliente.codigo))
await cdp.evaluar(establecer('input[name="marca"]', 'Samsung'))
await cdp.evaluar(establecer('input[name="modelo"]', 'Galaxy A54 Prueba'))
await cdp.evaluar(establecer('textarea[name="fallaReportada"]', 'No enciende después de una caída. Prueba integral automatizada.'))
await cdp.evaluar(establecer('textarea[name="accesorios"]', 'Funda transparente y bandeja SIM'))
await cdp.evaluar(establecer('input[name="ubicacion"]', 'Bandeja PRUEBAS-01'))
await cdp.evaluar(`document.querySelector('input[name="verificacionPendiente"]').click()`)
await cdp.cargarArchivo('input[name="fotos"]', resolve(salida, '01-listado-inicial.png'))
await cdp.captura('02-formulario-recepcion.png')
await cdp.evaluar(clickTexto('Crear orden'))
await cdp.esperar(`document.querySelector('.order-summary') && document.querySelector('.orders-drawer h2')?.textContent.includes('OR-')`, 25000)
await espera(800)
const codigoOrden = await cdp.evaluar(`document.querySelector('.orders-drawer h2').textContent.split('·')[0].trim()`)
await cdp.captura('03-recepcion-registrada.png')

await cdp.evaluar(clickTexto('Trabajos', '.order-tabs button'))
await cdp.esperar(`document.querySelector('.orders-form.compact input[name="descripcion"]')`)
for (const descripcion of ['Diagnóstico de placa y línea de encendido', 'Cambio de conector de carga']) {
  await cdp.evaluar(establecer('.orders-form.compact input[name="descripcion"]', descripcion))
  await cdp.evaluar(establecer('.orders-form.compact select[name="tecnicoCodigo"]', tecnico.codigo))
  await cdp.evaluar(establecer('.orders-form.compact textarea[name="diagnostico"]', 'Trabajo verificado durante la prueba integral.'))
  const cantidadAnterior = await cdp.evaluar(`document.querySelectorAll('.work-item').length`)
  await cdp.evaluar(clickTexto('Añadir trabajo'))
  await cdp.esperar(`document.querySelectorAll('.work-item').length === ${cantidadAnterior + 1}`, 20000)
}
await cdp.captura('04-trabajos-asignados.png')

await cdp.evaluar(clickTexto('Presupuesto', '.order-tabs button'))
await cdp.esperar(`document.querySelectorAll('.budget-line').length === 2`)
await cdp.evaluar(`(() => { const valores = [350, 180]; document.querySelectorAll('.budget-line > input').forEach((input, indice) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(input, valores[indice]); input.dispatchEvent(new Event('input', {bubbles:true})); input.dispatchEvent(new Event('change', {bubbles:true})); }); })()`)
await cdp.evaluar(establecer('.orders-form.compact textarea[name="notas"]', 'Primera versión de prueba'))
await cdp.evaluar(clickTexto('Guardar nueva versión'))
await cdp.esperar(`document.querySelectorAll('.budget-item').length === 1`, 20000)
await cdp.captura('05-presupuesto-version-1.png')
await cdp.evaluar(clickTexto('Solicitar cambio', '.budget-item button'))
await cdp.esperar(`!Array.from(document.querySelectorAll('.budget-item button')).some((boton) => boton.textContent.includes('Solicitar cambio'))`, 20000)
await cdp.evaluar(`(() => { const valores = [400, 200]; document.querySelectorAll('.budget-line > input').forEach((input, indice) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(input, valores[indice]); input.dispatchEvent(new Event('input', {bubbles:true})); input.dispatchEvent(new Event('change', {bubbles:true})); }); })()`)
await cdp.evaluar(establecer('.orders-form.compact textarea[name="notas"]', 'Segunda versión aprobable'))
await cdp.evaluar(clickTexto('Guardar nueva versión'))
await cdp.esperar(`document.querySelectorAll('.budget-item').length === 2`, 20000)
await cdp.evaluar(`Array.from(document.querySelectorAll('.budget-item'))[0].querySelector('button').click()`)
await cdp.esperar(`document.querySelector('.budget-item > span')?.textContent.includes('aprobado')`, 20000)
await cdp.captura('06-presupuesto-versionado-aprobado.png')

await cdp.evaluar(clickTexto('Pagos', '.order-tabs button'))
await cdp.esperar(`document.querySelector('input[name="monto"]')`)
for (const [tipo, monto, referencia] of [['anticipo', '250', 'ANT-PRUEBA'], ['pago', '300', 'PAGO-PRUEBA']]) {
  await cdp.evaluar(establecer('select[name="tipo"]', tipo))
  await cdp.evaluar(establecer('input[name="monto"]', monto))
  await cdp.evaluar(establecer('select[name="metodo"]', tipo === 'anticipo' ? 'qr' : 'efectivo'))
  await cdp.evaluar(establecer('input[name="referencia"]', referencia))
  const cantidadAnterior = await cdp.evaluar(`document.querySelectorAll('.payment-item').length`)
  await cdp.evaluar(clickTexto('Registrar pago'))
  await cdp.esperar(`document.querySelectorAll('.payment-item').length === ${cantidadAnterior + 1}`, 20000)
}
await cdp.captura('07-anticipos-y-pagos.png')

await cdp.evaluar(clickTexto('Seguimiento', '.order-tabs button'))
await cdp.esperar(`document.querySelector('select[name="estado"]')`)
for (const [estado, paso] of [['en_reparacion', 'Ejecutar trabajos aprobados'], ['listo', 'Avisar al cliente'], ['entregado', 'Equipo entregado al cliente']]) {
  await cdp.evaluar(establecer('select[name="estado"]', estado))
  await cdp.evaluar(establecer('textarea[name="diagnostico"]', 'Falla de alimentación y conector de carga dañado. Diagnóstico confirmado.'))
  await cdp.evaluar(establecer('input[name="ubicacion"]', estado === 'entregado' ? 'Entregado' : 'Mesa técnica 2'))
  await cdp.evaluar(establecer('input[name="siguientePaso"]', paso))
  await cdp.evaluar(clickTexto('Guardar seguimiento'))
  await cdp.esperar(`document.querySelector('.order-summary .order-state')?.className.includes('state-${estado}')`, 20000)
}
await cdp.captura('08-orden-entregada.png')

await cdp.evaluar(clickTexto('Fotos', '.order-tabs button'))
await cdp.esperar(`document.querySelector('.orders-form.compact input[name="fotos"]')`)
for (const [tipo, archivo] of [['diagnostico', '04-trabajos-asignados.png'], ['entrega', '08-orden-entregada.png']]) {
  await cdp.evaluar(establecer('.orders-form.compact select[name="tipo"]', tipo))
  await cdp.cargarArchivo('.orders-form.compact input[name="fotos"]', resolve(salida, archivo))
  const cantidadAnterior = await cdp.evaluar(`document.querySelectorAll('.photo-item').length`)
  await cdp.evaluar(clickTexto('Adjuntar fotografías'))
  await cdp.esperar(`document.querySelectorAll('.photo-item').length === ${cantidadAnterior + 1}`, 20000)
}
await cdp.captura('09-fotografias-privadas.png')

const detalle = await cdp.evaluar(await expresionApi(`/ordenes/${codigoOrden}`))
const foto = detalle.fotos.at(0)
const verificacionPrivacidad = foto ? await cdp.evaluar(`(() => Promise.all([
  fetch(${literal(`${api}${foto.url}`)}).then((r) => r.status),
  fetch(${literal(`${api}${foto.url}`)}, { headers: { Authorization: 'Bearer ' + (localStorage.getItem('zion_token') || sessionStorage.getItem('zion_token')) } }).then((r) => r.status)
]).then(([sinSesion, conSesion]) => ({ sinSesion, conSesion })))()`) : null

const resultado = {
  ejecutadoEn: new Date().toISOString(), marcaPrueba, usuario: usuario.nombreUsuario,
  clienteCodigo: cliente.codigo, tecnicoCodigo: tecnico.codigo, ordenCodigo: codigoOrden,
  estadoFinal: detalle.estado, trabajos: detalle.trabajos.length, presupuestos: detalle.presupuestos.length,
  pagos: detalle.pagos.length, fotografias: detalle.fotos.length, pagado: detalle.pagado, saldo: detalle.saldo,
  privacidadFoto: verificacionPrivacidad,
}
await writeFile(resolve(salida, 'resultado-integracion.json'), `${JSON.stringify(resultado, null, 2)}\n`, 'utf8')

await cdp.evaluar(`document.querySelector('.orders-drawer > header button[aria-label="Cerrar"]')?.click()`)
await cdp.esperar(`!document.querySelector('.orders-layer')`)
await espera(500)
await cdp.captura('10-listado-final.png')
cdp.cerrar()
console.log(JSON.stringify(resultado))
