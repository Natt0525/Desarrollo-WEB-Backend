import type { CampoFormulario } from '../compartido/tipos'

export const camposCelular: CampoFormulario[] = [
  { nombre: 'modelo', etiqueta: 'Marca y modelo exactos', obligatorio: true, grupo: 'Identificación del equipo' },
  { nombre: 'almacenamiento', etiqueta: 'Almacenamiento', obligatorio: true, grupo: 'Identificación del equipo' },
  { nombre: 'ram', etiqueta: 'Memoria RAM', obligatorio: true, grupo: 'Identificación del equipo' },
  { nombre: 'color', etiqueta: 'Color', obligatorio: true, grupo: 'Identificación del equipo' },
  { nombre: 'estadoEstetico', etiqueta: 'Estado estético', obligatorio: true, grupo: 'Identificación del equipo' },
  { nombre: 'bateria', etiqueta: 'Salud de batería (%)', tipo: 'number', minimo: 0, maximo: 100, obligatorio: true, grupo: 'Estado técnico' },
  { nombre: 'red', etiqueta: 'Red / conectividad', obligatorio: true, grupo: 'Estado técnico' },
  { nombre: 'glass', etiqueta: 'Glass', opciones: ['Original', 'Cambiado', 'Pendiente de verificar'], grupo: 'Estado técnico' },
  { nombre: 'pantalla', etiqueta: 'Pantalla', opciones: ['Original', 'Cambiado', 'Pendiente de verificar'], grupo: 'Estado técnico' },
  { nombre: 'bateriaComponente', etiqueta: 'Batería', opciones: ['Original', 'Cambiado', 'Pendiente de verificar'], grupo: 'Estado técnico' },
  { nombre: 'precio', etiqueta: 'Precio de venta (Bs)', tipo: 'number', minimo: 0.01, obligatorio: true, grupo: 'Compra y venta' },
  { nombre: 'costo', etiqueta: 'Costo de compra (Bs)', tipo: 'number', minimo: 0, obligatorio: true, grupo: 'Compra y venta' },
  { nombre: 'garantia', etiqueta: 'Garantía ofrecida', obligatorio: true, grupo: 'Compra y venta' },
  { nombre: 'accesorios', etiqueta: 'Accesorios incluidos', grupo: 'Compra y venta' },
  { nombre: 'imei', etiqueta: 'IMEI privado · 15 dígitos', obligatorio: true, grupo: 'Control interno y fotografías' },
  { nombre: 'notas', etiqueta: 'Observaciones y características adicionales', tipo: 'textarea', grupo: 'Control interno y fotografías' },
  {
    nombre: 'imagenes',
    etiqueta: 'Fotografías de la unidad · máximo 5 archivos JPG, PNG o WebP, 3 MB cada uno',
    tipo: 'file',
    multiple: true,
    accept: 'image/jpeg,image/png,image/webp',
    grupo: 'Control interno y fotografías',
  },
]
