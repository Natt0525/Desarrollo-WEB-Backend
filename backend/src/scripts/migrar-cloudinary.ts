import { v2 as cloudinary, type UploadApiOptions, type UploadApiResponse } from 'cloudinary';
import mysql, { type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

type TipoEntrega = 'upload' | 'authenticated';

type RegistroFoto = RowDataPacket & {
  id: string;
  ruta: string;
};

type FotoPendiente = {
  tabla: 'fotos_celulares_usados' | 'fotos_pantallas' | 'fotos_ordenes_reparacion';
  id: string;
  rutaAnterior: string;
  rutaLocal: string;
  carpeta: string;
  tipo: TipoEntrega;
};

type FotoSubida = FotoPendiente & {
  publicId: string;
  rutaNueva: string;
};

function variable(nombre: string, predeterminado?: string) {
  const valor = process.env[nombre] || predeterminado;
  if (!valor) throw new Error(`Falta la variable ${nombre}.`);
  return valor;
}

function subir(buffer: Buffer, opciones: UploadApiOptions) {
  return new Promise<UploadApiResponse>((resolver, rechazar) => {
    const flujo = cloudinary.uploader.upload_stream(opciones, (error, resultado) => {
      if (error || !resultado) return rechazar(error ?? new Error('Cloudinary no devolvió la fotografía subida.'));
      resolver(resultado);
    });
    flujo.end(buffer);
  });
}

async function main() {
  const cloudName = variable('CLOUDINARY_CLOUD_NAME');
  const apiKey = variable('CLOUDINARY_API_KEY');
  const apiSecret = variable('CLOUDINARY_API_SECRET');
  const certificado = await readFile(variable('TIDB_CA_PATH'));
  const baseDatos = variable('DB_DATABASE', 'bdtecnico4');
  const raizStorage = resolve(process.cwd(), 'storage');

  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  const conexion = await mysql.createConnection({
    host: variable('TIDB_HOST'),
    port: Number(variable('TIDB_PORT', '4000')),
    user: variable('TIDB_USER'),
    password: variable('TIDB_PASSWORD'),
    database: baseDatos,
    ssl: { ca: certificado, rejectUnauthorized: true },
    charset: 'utf8mb4',
    supportBigNumbers: true,
    bigNumberStrings: true,
  });

  const definiciones = [
    { tabla: 'fotos_celulares_usados' as const, carpeta: 'celulares', tipo: 'upload' as const, raiz: resolve(raizStorage, 'public') },
    { tabla: 'fotos_pantallas' as const, carpeta: 'pantallas', tipo: 'upload' as const, raiz: resolve(raizStorage, 'public') },
    { tabla: 'fotos_ordenes_reparacion' as const, carpeta: 'ordenes', tipo: 'authenticated' as const, raiz: resolve(raizStorage, 'private', 'ordenes') },
  ];
  const pendientes: FotoPendiente[] = [];

  try {
    for (const definicion of definiciones) {
      const [filas] = await conexion.query<RegistroFoto[]>(
        `SELECT id, ruta_almacenamiento AS ruta FROM \`${definicion.tabla}\` ORDER BY id`,
      );
      for (const fila of filas) {
        if (fila.ruta.startsWith('cloudinary:')) continue;
        const rutaLocal = resolve(definicion.raiz, fila.ruta);
        if (!rutaLocal.startsWith(`${definicion.raiz}${sep}`)) {
          throw new Error(`Ruta insegura en ${definicion.tabla}, id ${fila.id}.`);
        }
        await readFile(rutaLocal);
        pendientes.push({
          tabla: definicion.tabla,
          id: fila.id,
          rutaAnterior: fila.ruta,
          rutaLocal,
          carpeta: definicion.carpeta,
          tipo: definicion.tipo,
        });
      }
    }

    if (pendientes.length === 0) {
      console.log('No hay fotografías locales pendientes de migración.');
      return;
    }

    console.log(`Se migrarán ${pendientes.length} fotografías referenciadas por la base.`);
    const subidas: FotoSubida[] = [];
    try {
      for (const [indice, foto] of pendientes.entries()) {
        const resultado = await subir(await readFile(foto.rutaLocal), {
          resource_type: 'image',
          type: foto.tipo,
          folder: `zion-tech/${foto.tipo === 'upload' ? 'public' : 'private'}/${foto.carpeta}`,
          public_id: crypto.randomUUID(),
          overwrite: false,
        });
        subidas.push({
          ...foto,
          publicId: resultado.public_id,
          rutaNueva: `cloudinary:${foto.tipo}:${resultado.public_id}`,
        });
        console.log(`Subida ${indice + 1}/${pendientes.length}.`);
      }

      await conexion.beginTransaction();
      for (const foto of subidas) {
        const [resultado] = await conexion.execute<ResultSetHeader>(
          `UPDATE \`${foto.tabla}\` SET ruta_almacenamiento = ? WHERE id = ? AND ruta_almacenamiento = ?`,
          [foto.rutaNueva, foto.id, foto.rutaAnterior],
        );
        if (resultado.affectedRows !== 1) {
          throw new Error(`La fotografía ${foto.tabla}/${foto.id} cambió durante la migración.`);
        }
      }
      await conexion.commit();
      console.log(`Migración completada: ${subidas.length} fotografías en Cloudinary y rutas actualizadas en TiDB.`);
      console.log('Los archivos locales originales se conservaron como respaldo.');
    } catch (error) {
      await conexion.rollback();
      await Promise.all(subidas.map((foto) => cloudinary.uploader.destroy(foto.publicId, {
        resource_type: 'image',
        type: foto.tipo,
        invalidate: true,
      })));
      throw error;
    }
  } finally {
    await conexion.end();
  }
}

try {
  await main();
} catch (error) {
  const mensaje = error instanceof Error
    ? error.message
    : typeof error === 'object' && error && 'message' in error
      ? String(error.message)
      : String(error);
  if (mensaje.includes('Invalid Signature')) {
    console.error('Cloudinary rechazó las credenciales. Copia el API Secret de la misma fila que el API Key, sin incluir CLOUDINARY_URL.');
  } else {
    console.error(`No se pudo completar la migración: ${mensaje}`);
  }
  process.exitCode = 1;
}
