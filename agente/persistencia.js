// Guardado cifrado de las conversaciones en un archivo (volumen de Railway).
// Cifrado AES-256-GCM con la clave de la variable CLAVE_CIFRADO (64 caracteres hexadecimales).
// Sin dependencias: solo módulos de Node.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

export function claveValida(hex) {
  return typeof hex === 'string' && /^[0-9a-fA-F]{64}$/.test(hex);
}

export function cifrar(objeto, claveHex) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', Buffer.from(claveHex, 'hex'), iv);
  const datos = Buffer.concat([c.update(JSON.stringify(objeto), 'utf8'), c.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), datos: datos.toString('base64') });
}

export function descifrar(texto, claveHex) {
  const { v, iv, tag, datos } = JSON.parse(texto);
  if (v !== 1) throw new Error('formato desconocido');
  const d = createDecipheriv('aes-256-gcm', Buffer.from(claveHex, 'hex'), Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  const plano = Buffer.concat([d.update(Buffer.from(datos, 'base64')), d.final()]);
  return JSON.parse(plano.toString('utf8'));
}

// Lee el archivo; si no existe devuelve null. Si la clave no sirve, lanza error (no se pisa el archivo).
export function leerArchivo(ruta, claveHex) {
  if (!existsSync(ruta)) return null;
  return descifrar(readFileSync(ruta, 'utf8'), claveHex);
}

// Escritura atómica: archivo temporal y renombrado, para no dejar el archivo a medias.
export function escribirArchivo(ruta, claveHex, objeto) {
  mkdirSync(dirname(ruta), { recursive: true });
  const tmp = `${ruta}.tmp`;
  writeFileSync(tmp, cifrar(objeto, claveHex), { mode: 0o600 });
  renameSync(tmp, ruta);
}
