import { afterEach, describe, expect, it } from 'vitest';
import { urlImagen } from './almacenamiento-imagenes.js';

const entornoOriginal = { ...process.env };

afterEach(() => {
  process.env = { ...entornoOriginal };
});

describe('urlImagen', () => {
  it('keeps local storage routes behind the API', () => {
    expect(urlImagen('celulares/foto.jpg')).toBe('/archivos/celulares/foto.jpg');
  });

  it('builds optimized HTTPS URLs for public Cloudinary assets', () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'nube-prueba';
    process.env.CLOUDINARY_API_KEY = 'clave-prueba';
    process.env.CLOUDINARY_API_SECRET = 'secreto-prueba';
    const url = urlImagen('cloudinary:upload:zion-tech/public/celulares/foto');
    expect(url).toMatch(/^https:\/\/res\.cloudinary\.com\/nube-prueba\/image\/upload\//);
    expect(url).toContain('f_auto');
    expect(url).toContain('q_auto');
  });

  it('rejects attempts to expose authenticated assets publicly', () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'nube-prueba';
    process.env.CLOUDINARY_API_KEY = 'clave-prueba';
    process.env.CLOUDINARY_API_SECRET = 'secreto-prueba';
    expect(() => urlImagen('cloudinary:authenticated:zion-tech/private/ordenes/foto')).toThrow(
      'Una fotografía privada no puede publicarse.',
    );
  });
});
