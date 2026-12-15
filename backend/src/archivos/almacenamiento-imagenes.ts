import { BadRequestException } from '@nestjs/common';
import { v2 as cloudinary, type UploadApiOptions, type UploadApiResponse } from 'cloudinary';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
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

type TipoEntregaCloudinary = 'upload' | 'authenticated';

export const RUTA_FOTOS_PUBLICAS = resolve(process.cwd(), 'storage', 'public');
export const RUTA_FOTOS_PRIVADAS = resolve(process.cwd(), 'storage', 'private', 'ordenes');

const PREFIJO_CLOUDINARY = 'cloudinary:';
const CARPETA_CLOUDINARY = 'zion-tech';
const extensiones = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

function usaCloudinary() {
  return process.env.STORAGE_PROVIDER === 'cloudinary';
}

function configurarCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary requiere CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET.');
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
}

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

function validarArchivos(archivos: ArchivoSubido[], mensajeMaximo: string) {
  if (archivos.length === 0) throw new BadRequestException('Selecciona al menos una fotografía.');
  if (archivos.length > 5) throw new BadRequestException(mensajeMaximo);
  for (const archivo of archivos) {
    if (!extensiones.has(archivo.mimetype) || !contenidoValido(archivo)) {
      throw new BadRequestException('Las fotografías deben ser archivos JPG, PNG o WebP válidos.');
    }
    if (archivo.size > 3 * 1024 * 1024) {
      throw new BadRequestException('Cada fotografía debe pesar 3 MB o menos.');
    }
  }
}

function rutaCloudinary(tipo: TipoEntregaCloudinary, publicId: string) {
  return `${PREFIJO_CLOUDINARY}${tipo}:${publicId}`;
}

function datosRutaCloudinary(ruta: string) {
  const coincidencia = /^cloudinary:(upload|authenticated):(.+)$/.exec(ruta);
  if (!coincidencia) return null;
  return { tipo: coincidencia[1] as TipoEntregaCloudinary, publicId: coincidencia[2] };
}

function subirCloudinary(buffer: Buffer, opciones: UploadApiOptions) {
  configurarCloudinary();
  return new Promise<UploadApiResponse>((resolver, rechazar) => {
    const flujo = cloudinary.uploader.upload_stream(opciones, (error, resultado) => {
      if (error || !resultado) return rechazar(error ?? new Error('Cloudinary no devolvió el archivo subido.'));
      resolver(resultado);
    });
    flujo.end(buffer);
  });
}

async function guardarEnCloudinary(
  archivos: ArchivoSubido[],
  carpeta: string,
  tipo: TipoEntregaCloudinary,
) {
  const guardadas: ImagenGuardada[] = [];
  try {
    for (const archivo of archivos) {
      const resultado = await subirCloudinary(archivo.buffer, {
        resource_type: 'image',
        type: tipo,
        folder: `${CARPETA_CLOUDINARY}/${tipo === 'upload' ? 'public' : 'private'}/${carpeta}`,
        public_id: crypto.randomUUID(),
        overwrite: false,
      });
      guardadas.push({
        ruta: rutaCloudinary(tipo, resultado.public_id),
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

export async function guardarImagenes(archivos: ArchivoSubido[], carpeta: string) {
  validarArchivos(archivos, 'Puedes subir como máximo cinco fotografías.');
  if (usaCloudinary()) return guardarEnCloudinary(archivos, carpeta, 'upload');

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

export async function guardarImagenesPrivadas(archivos: ArchivoSubido[]) {
  validarArchivos(archivos, 'Puedes subir como máximo cinco fotografías por vez.');
  if (usaCloudinary()) return guardarEnCloudinary(archivos, 'ordenes', 'authenticated');

  await mkdir(RUTA_FOTOS_PRIVADAS, { recursive: true });
  const guardadas: ImagenGuardada[] = [];
  try {
    for (const archivo of archivos) {
      const nombre = `${crypto.randomUUID()}${extensiones.get(archivo.mimetype)}`;
      await writeFile(resolve(RUTA_FOTOS_PRIVADAS, nombre), archivo.buffer, { flag: 'wx' });
      guardadas.push({
        ruta: nombre,
        nombreOriginal: basename(archivo.originalname).slice(0, 255),
        tipoMime: archivo.mimetype,
        tamano: archivo.size,
      });
    }
    return guardadas;
  } catch (error) {
    await eliminarImagenesPrivadas(guardadas.map(({ ruta }) => ruta));
    throw error;
  }
}

export async function eliminarImagenes(rutas: string[]) {
  await Promise.all(rutas.map(async (ruta) => {
    const remota = datosRutaCloudinary(ruta);
    if (remota) {
      configurarCloudinary();
      await cloudinary.uploader.destroy(remota.publicId, { resource_type: 'image', type: remota.tipo, invalidate: true });
      return;
    }
    const archivo = resolve(RUTA_FOTOS_PUBLICAS, ruta);
    if (!archivo.startsWith(`${RUTA_FOTOS_PUBLICAS}${sep}`)) return;
    await rm(archivo, { force: true });
  }));
}

export async function eliminarImagenesPrivadas(rutas: string[]) {
  await Promise.all(rutas.map(async (ruta) => {
    const remota = datosRutaCloudinary(ruta);
    if (remota) {
      configurarCloudinary();
      await cloudinary.uploader.destroy(remota.publicId, { resource_type: 'image', type: remota.tipo, invalidate: true });
      return;
    }
    const archivo = resolve(RUTA_FOTOS_PRIVADAS, ruta);
    if (!archivo.startsWith(`${RUTA_FOTOS_PRIVADAS}${sep}`)) return;
    await rm(archivo, { force: true });
  }));
}

export async function leerImagenPrivada(ruta: string) {
  const remota = datosRutaCloudinary(ruta);
  if (remota) {
    if (remota.tipo !== 'authenticated') throw new BadRequestException('Ruta de fotografía privada inválida.');
    configurarCloudinary();
    const urlFirmada = cloudinary.url(remota.publicId, {
      resource_type: 'image',
      type: 'authenticated',
      secure: true,
      sign_url: true,
    });
    const respuesta = await fetch(urlFirmada);
    if (!respuesta.ok) throw new Error(`Cloudinary no pudo entregar la fotografía privada (${respuesta.status}).`);
    return Buffer.from(await respuesta.arrayBuffer());
  }

  const archivo = resolve(RUTA_FOTOS_PRIVADAS, ruta);
  if (!archivo.startsWith(`${RUTA_FOTOS_PRIVADAS}${sep}`)) {
    throw new BadRequestException('Ruta de fotografía inválida.');
  }
  return readFile(archivo);
}

export function urlImagen(ruta: string) {
  const remota = datosRutaCloudinary(ruta);
  if (!remota) return `/archivos/${ruta.replaceAll('\\', '/')}`;
  if (remota.tipo !== 'upload') throw new BadRequestException('Una fotografía privada no puede publicarse.');
  configurarCloudinary();
  return cloudinary.url(remota.publicId, {
    resource_type: 'image',
    type: 'upload',
    secure: true,
    fetch_format: 'auto',
    quality: 'auto',
  });
}
