// Almacén de conversaciones. Vive en memoria y, si se configuran archivo y clave, se guarda
// cifrado en disco para sobrevivir a los reinicios. Todo expira por inactividad (por defecto 30 días).
// El identificador del cliente se guarda como hash; el número se conserva solo dentro de la
// conversación (cifrado en disco) porque el panel lo necesita para responder.
import { createHash } from 'node:crypto';
import { leerArchivo, escribirArchivo } from './persistencia.js';

export function hashCliente(numero, sal = '') {
  return createHash('sha256').update(sal + numero).digest('hex').slice(0, 16);
}

export function crearAlmacen({ horasRetencion = 720, ahora = () => Date.now(), archivo = '', clave = '', log = console.log } = {}) {
  const conversaciones = new Map(); // id -> {estado, historial, mensajes, ultimo, numero, noLeido, ...}
  const ajustes = {}; // preferencias del equipo (respuestas rápidas), se guardan junto a las conversaciones
  const vistos = new Map(); // id mensaje -> ts
  const ventanas = new Map(); // id -> [ts]
  const ttl = horasRetencion * 3600 * 1000;
  const persistente = Boolean(archivo && clave);
  let temporizador = null;

  if (persistente) {
    const datos = leerArchivo(archivo, clave); // si la clave no sirve, falla a propósito: no se sobrescribe nada
    if (datos?.ajustes) Object.assign(ajustes, datos.ajustes);
    if (datos?.conversaciones) for (const [k, v] of Object.entries(datos.conversaciones)) conversaciones.set(k, v);
    log(`almacén persistente: ${conversaciones.size} conversaciones cargadas`);
  }

  function limpiar() {
    const t = ahora();
    let cambio = false;
    for (const [k, v] of conversaciones) if (t - v.ultimo > ttl) { conversaciones.delete(k); cambio = true; }
    for (const [k, ts] of vistos) if (t - ts > ttl) vistos.delete(k);
    for (const [k, arr] of ventanas) {
      const r = arr.filter((x) => t - x < 3600 * 1000);
      if (r.length) ventanas.set(k, r); else ventanas.delete(k);
    }
    if (cambio) guardar();
  }

  function escribirYa() {
    temporizador = null;
    if (!persistente) return;
    try {
      escribirArchivo(archivo, clave, { conversaciones: Object.fromEntries(conversaciones), ajustes });
    } catch (e) {
      log(`no se pudo guardar el almacén: ${e.message}`);
    }
  }

  // Guardado diferido: junta varios cambios seguidos en una sola escritura.
  function guardar() {
    if (!persistente || temporizador) return;
    temporizador = setTimeout(escribirYa, 300);
    temporizador.unref?.();
  }

  return {
    obtener(id) {
      limpiar();
      let c = conversaciones.get(id);
      if (!c) {
        c = { estado: 'nuevo', historial: [], mensajes: [], ultimo: ahora() };
        conversaciones.set(id, c);
      }
      c.ultimo = ahora();
      return c;
    },
    buscar(id) {
      limpiar();
      return conversaciones.get(id) || null;
    },
    listar() {
      limpiar();
      return [...conversaciones.entries()].map(([id, c]) => ({ id, c }));
    },
    borrar(id) {
      conversaciones.delete(id);
      ventanas.delete(id);
      guardar();
    },
    guardar,
    ajuste: (k) => ajustes[k],
    fijarAjuste(k, v) { ajustes[k] = v; guardar(); },
    // Escribe de inmediato (apagado del servidor).
    vaciar() {
      if (temporizador) { clearTimeout(temporizador); }
      escribirYa();
    },
    yaVisto(idMensaje) {
      if (vistos.has(idMensaje)) return true;
      vistos.set(idMensaje, ahora());
      return false;
    },
    // Devuelve true si el cliente superó el límite por hora.
    limitado(id, max) {
      const t = ahora();
      const arr = (ventanas.get(id) || []).filter((x) => t - x < 3600 * 1000);
      arr.push(t);
      ventanas.set(id, arr);
      return arr.length > max;
    },
    tamano: () => conversaciones.size,
    persistente,
  };
}
