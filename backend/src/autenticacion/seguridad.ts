import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

export function clasificarContrasena(valor: string): 'debil' | 'intermedia' | 'fuerte' {
  let puntos = valor.length >= 12 ? 2 : 1;
  puntos += /[a-z]/.test(valor) && /[A-Z]/.test(valor) ? 1 : 0;
  puntos += /\d/.test(valor) ? 1 : 0;
  puntos += /[^a-zA-Z0-9]/.test(valor) ? 1 : 0;
  return puntos >= 5 ? 'fuerte' : puntos >= 3 ? 'intermedia' : 'debil';
}

export async function derivarContrasena(valor: string) {
  const sal = randomBytes(16).toString('hex');
  const derivada = (await scrypt(valor, sal, 64)) as Buffer;
  return `scrypt:${sal}:${derivada.toString('hex')}`;
}

export async function verificarContrasena(valor: string, almacenada: string) {
  const [algoritmo, sal, hash] = almacenada.split(':');
  if (algoritmo !== 'scrypt' || !sal || !hash) return false;
  const derivada = (await scrypt(valor, sal, 64)) as Buffer;
  const esperada = Buffer.from(hash, 'hex');
  return esperada.length === derivada.length && timingSafeEqual(esperada, derivada);
}

export const generarToken = () => randomBytes(32).toString('base64url');
export const hashToken = (valor: string) => createHash('sha256').update(valor).digest('hex');

export function tokensCoinciden(recibido: string, esperado: string) {
  const hashRecibido = Buffer.from(hashToken(recibido), 'hex');
  const hashEsperado = Buffer.from(hashToken(esperado), 'hex');
  return timingSafeEqual(hashRecibido, hashEsperado);
}
