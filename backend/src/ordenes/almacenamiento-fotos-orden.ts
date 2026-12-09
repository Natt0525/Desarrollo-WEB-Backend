import { BadRequestException } from '@nestjs/common';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, resolve, sep } from 'node:path';
import type { ArchivoSubido } from '../archivos/almacenamiento-imagenes.js';

const RUTA_PRIVADA = resolve(process.cwd(), 'storage', 'private', 'ordenes');
const extensiones = new Map([['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp']]);

function contenidoValido(archivo: ArchivoSubido) {
  const bytes = archivo.buffer;
  if (archivo.mimetype === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9;
  if (archivo.mimetype === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
}

export async function guardarFotosOrden(archivos: ArchivoSubido[]) {
  if (!archivos.length) throw new BadRequestException('Selecciona al menos una fotografía.');
  if (archivos.length > 5) throw new BadRequestException('Puedes subir como máximo cinco fotografías por vez.');
  for (const archivo of archivos) {
    if (!extensiones.has(archivo.mimetype) || !contenidoValido(archivo)) throw new BadRequestException('Las fotografías deben ser JPG, PNG o WebP válidos.');
    if (archivo.size > 3 * 1024 * 1024) throw new BadRequestException('Cada fotografía debe pesar 3 MB o menos.');
  }
  await mkdir(RUTA_PRIVADA, { recursive: true });
  const guardadas: Array<{ ruta: string; nombreOriginal: string; tipoMime: string; tamano: number }> = [];
  try {
    for (const archivo of archivos) {
      const nombre = `${crypto.randomUUID()}${extensiones.get(archivo.mimetype)}`;
      await writeFile(resolve(RUTA_PRIVADA, nombre), archivo.buffer, { flag: 'wx' });
      guardadas.push({ ruta: nombre, nombreOriginal: basename(archivo.originalname).slice(0, 255), tipoMime: archivo.mimetype, tamano: archivo.size });
    }
    return guardadas;
  } catch (error) {
    await Promise.all(guardadas.map(({ ruta }) => rm(resolve(RUTA_PRIVADA, ruta), { force: true })));
    throw error;
  }
}

export function leerFotoOrden(ruta: string) {
  const archivo = resolve(RUTA_PRIVADA, ruta);
  if (!archivo.startsWith(`${RUTA_PRIVADA}${sep}`)) throw new BadRequestException('Ruta de fotografía inválida.');
  return readFile(archivo);
}
