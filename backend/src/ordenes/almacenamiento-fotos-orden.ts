import {
  guardarImagenesPrivadas,
  leerImagenPrivada,
  type ArchivoSubido,
} from '../archivos/almacenamiento-imagenes.js';

export function guardarFotosOrden(archivos: ArchivoSubido[]) {
  return guardarImagenesPrivadas(archivos);
}

export function leerFotoOrden(ruta: string) {
  return leerImagenPrivada(ruta);
}
