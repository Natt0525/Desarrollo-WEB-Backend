import { BadRequestException } from '@nestjs/common';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { basename, resolve, sep } from 'node:path';

export type ArchivoSubido = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

export type ImagenGuardada = {
  ruta: string;
  nombreOriginal: string;
  tipoMime: string;
  tamano: number;
};

export const RUTA_FOTOS_PUBLICAS = resolve(process.cwd(), 'storage', 'public');

const extensiones = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

function contenidoValido(archivo: ArchivoSubido) {
  const bytes = archivo.buffer;
  if (archivo.mimetype === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9;
  }
  if (archivo.mimetype === 'image/png') {
    return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  return bytes.subarray(0, 4).toString('ascii') === 'RIFF'
    && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
}

export async function guardarImagenes(archivos: ArchivoSubido[], carpeta: string) {
  if (archivos.length === 0) throw new BadRequestException('Selecciona al menos una fotografía.');
  if (archivos.length > 5) throw new BadRequestException('Puedes subir como máximo cinco fotografías.');

  for (const archivo of archivos) {
    if (!extensiones.has(archivo.mimetype) || !contenidoValido(archivo)) {
      throw new BadRequestException('Las fotografías deben ser archivos JPG, PNG o WebP válidos.');
    }
    if (archivo.size > 3 * 1024 * 1024) {
      throw new BadRequestException('Cada fotografía debe pesar 3 MB o menos.');
    }
  }

  const directorio = resolve(RUTA_FOTOS_PUBLICAS, carpeta);
  await mkdir(directorio, { recursive: true });
  const guardadas: ImagenGuardada[] = [];

  try {
    for (const archivo of archivos) {
      const nombre = `${crypto.randomUUID()}${extensiones.get(archivo.mimetype)}`;
      const ruta = `${carpeta}/${nombre}`;
      await writeFile(resolve(RUTA_FOTOS_PUBLICAS, ruta), archivo.buffer, { flag: 'wx' });
      guardadas.push({
        ruta,
        nombreOriginal: basename(archivo.originalname).slice(0, 255),
        tipoMime: archivo.mimetype,
        tamano: archivo.size,
      });
    }
    return guardadas;
  } catch (error) {
    await eliminarImagenes(guardadas.map(({ ruta }) => ruta));
    throw error;
  }
}

export async function eliminarImagenes(rutas: string[]) {
  await Promise.all(rutas.map(async (ruta) => {
    const archivo = resolve(RUTA_FOTOS_PUBLICAS, ruta);
    if (!archivo.startsWith(`${RUTA_FOTOS_PUBLICAS}${sep}`)) return;
    await rm(archivo, { force: true });
  }));
}

export function urlImagen(ruta: string) {
  return `/archivos/${ruta.replaceAll('\\', '/')}`;
}
