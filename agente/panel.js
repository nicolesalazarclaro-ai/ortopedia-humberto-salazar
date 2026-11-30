// Panel del equipo: ver conversaciones, recibir la alerta de derivación y responder por el mismo
// número oficial. Protegido con contraseña (HTTP Basic). Sin dependencias.
import { readFileSync } from 'node:fs';
import { timingSafeEqual, createHash } from 'node:crypto';
import { registrar } from './conversacion.js';
import { TIPOS_ARCHIVO, MAX_BYTES_ARCHIVO } from './whatsapp.js';

const ARCHIVOS = {
  '/panel': ['panel/index.html', 'text/html; charset=utf-8'],
  '/panel/app.js': ['panel/app.js', 'text/javascript; charset=utf-8'],
  '/panel/estilo.css': ['panel/estilo.css', 'text/css; charset=utf-8'],
};
// Respuestas rápidas iniciales (editables desde el panel). Sin precios, plazos ni promesas.
export const RESPUESTAS_INICIALES = [
  { titulo: 'Saludo', texto: 'Hola, soy del equipo de Ortopedia Humberto Salazar. Ya vi tu consulta y te ayudo por aquí.' },
  { titulo: 'Pedir datos', texto: 'Para avanzar necesito tu comuna y saber si cuentas con indicación médica (solo sí o no).' },
  { titulo: 'Videollamada', texto: '¿Te acomoda que coordinemos una videollamada? Dime qué día y hora te sirven y te envío el enlace.' },
  { titulo: 'Cotización enviada', texto: 'Te envié tu cotización por este chat. Si tienes dudas, escríbeme por aquí.' },
  { titulo: 'Cierre', texto: 'Gracias por escribirnos. Quedamos atentos a lo que necesites.' },
];
const MAX_RESPUESTAS = 20;

const VENTANA_24H = 24 * 3600 * 1000;
const MAX_FALLOS = 5;
const BLOQUEO_MS = 10 * 60 * 1000;

const sha = (s) => createHash('sha256').update(String(s)).digest();

export function claveCorrecta(recibida, esperada) {
  if (!esperada) return false;
  return timingSafeEqual(sha(recibida), sha(esperada));
}

function leerJson(req, max = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0; const partes = [];
    req.on('data', (d) => { total += d.length; if (total > max) { reject(new Error('grande')); req.destroy(); } else partes.push(d); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(partes).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

const ETAPAS = ['nuevo', 'cotizando', 'esperando_pago', 'cerrado'];
const DIA_MS = 24 * 3600 * 1000;

function resumen(id, c, ahora) {
  const ult = c.mensajes?.length ? c.mensajes[c.mensajes.length - 1] : null;
  const ultCliente = [...(c.mensajes || [])].reverse().find((m) => m.de === 'cliente');
  return {
    id,
    estado: c.estado,
    noLeido: Boolean(c.noLeido),
    // Por atender (rojo): derivada y nadie del equipo la tomó. Con un profesional (verde): ya tomada.
    porAtender: c.estado === 'derivado' && !c.tomada,
    tomada: c.estado === 'derivado' && Boolean(c.tomada),
    motivo: c.motivo || '',
    resumen: c.resumen || '',
    ultimo: ult ? { de: ult.de, texto: ult.texto.slice(0, 120), ts: ult.ts } : null,
    actividad: c.ultimo,
    ventanaAbierta: Boolean(ultCliente && ahora - ultCliente.ts < VENTANA_24H),
    etapa: ETAPAS.includes(c.etapa) ? c.etapa : 'nuevo',
    seguimiento: c.seguimiento || 0,
    seguimientoVencido: Boolean(c.seguimiento && c.seguimiento <= ahora && c.etapa !== 'cerrado'),
    // El equipo escribió el último mensaje y el cliente no ha respondido en más de 24 h.
    sinRespuesta: Boolean(ult && ult.de === 'equipo' && ahora - ult.ts > DIA_MS && c.etapa !== 'cerrado'),
    nombre: c.nombre || '',
    nota: c.nota || '',
    numeroParcial: c.numero ? `+${String(c.numero).slice(0, 3)} … ${String(c.numero).slice(-4)}` : '',
  };
}

// Devuelve un manejador: (req, res, url) => Promise<boolean>; true si la ruta era del panel.
export function crearPanel({ cfg, almacen, wa, log = console.log, ahora = () => Date.now() }) {
  const fallos = new Map(); // ip -> {n, hasta}

  function autorizado(req) {
    const h = req.headers.authorization || '';
    if (!h.startsWith('Basic ')) return false;
    const [, ...resto] = Buffer.from(h.slice(6), 'base64').toString('utf8').split(':');
    return claveCorrecta(resto.join(':'), cfg.panelClave);
  }

  return async function manejar(req, res, url) {
    if (!(url.pathname === '/panel' || url.pathname.startsWith('/panel/'))) return false;

    const cab = {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
    };
    const enviar = (codigo, cuerpo, tipo = 'text/plain; charset=utf-8', extra = {}) => {
      res.writeHead(codigo, { ...cab, 'Content-Type': tipo, ...extra });
      res.end(cuerpo);
    };
    const json = (codigo, obj) => enviar(codigo, JSON.stringify(obj), 'application/json; charset=utf-8');

    if (!cfg.panelClave) { enviar(404, 'No encontrado'); return true; }

    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const f = fallos.get(ip);
    if (f && f.hasta > ahora() && f.n >= MAX_FALLOS) { enviar(429, 'Demasiados intentos. Espera unos minutos.'); return true; }

    if (!autorizado(req)) {
      const n = (f && f.hasta > ahora() ? f.n : 0) + (req.headers.authorization ? 1 : 0);
      fallos.set(ip, { n, hasta: ahora() + BLOQUEO_MS });
      enviar(401, 'Acceso restringido', 'text/plain; charset=utf-8', { 'WWW-Authenticate': 'Basic realm="Panel Ortopedia Humberto Salazar", charset="UTF-8"' });
      return true;
    }
    fallos.delete(ip);

    // Archivos estáticos
    if (req.method === 'GET' && ARCHIVOS[url.pathname]) {
      const [ruta, tipo] = ARCHIVOS[url.pathname];
      enviar(200, readFileSync(new URL('./' + ruta, import.meta.url)), tipo);
      return true;
    }

    // API
    if (url.pathname.startsWith('/panel/api/')) {
      try {
        if (req.method === 'GET' && url.pathname === '/panel/api/conversaciones') {
          const t = ahora();
          const q = (url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 100);
          const qDigitos = q.replace(/\D/g, '');
          const fEtapa = url.searchParams.get('etapa') || '';
          const fSeg = url.searchParams.get('seguimiento') === '1';
          const todas = almacen.listar()
            .filter(({ c }) => c.estado === 'derivado' || (c.mensajes && c.mensajes.length))
            .map(({ id, c }) => ({ c, r: resumen(id, c, t) }));
          const lista = todas
            .filter(({ c, r }) => {
              if (fEtapa && r.etapa !== fEtapa) return false;
              if (fSeg && !r.seguimientoVencido) return false;
              if (!q) return true;
              if (String(c.nombre || '').toLowerCase().includes(q) || String(c.nota || '').toLowerCase().includes(q)) return true;
              if (qDigitos.length >= 3 && String(c.numero || '').includes(qDigitos)) return true;
              return (c.mensajes || []).some((m) => m.texto.toLowerCase().includes(q));
            })
            .map(({ r }) => r)
            .sort((a, b) => (b.porAtender - a.porAtender) || (b.seguimientoVencido - a.seguimientoVencido) || (b.noLeido - a.noLeido) || (b.actividad - a.actividad));
          const vencidos = todas.filter(({ r }) => r.seguimientoVencido).length;
          json(200, { conversaciones: lista, sinLeer: todas.filter(({ r }) => r.porAtender).length, seguimientosVencidos: vencidos, retencionDias: Math.round(cfg.horasRetencion / 24) });
          return true;
        }
        const m = url.pathname.match(/^\/panel\/api\/conversacion\/([0-9a-f]{16})$/);
        if (req.method === 'GET' && m) {
          const c = almacen.buscar(m[1]);
          if (!c) { json(404, { error: 'No existe o ya expiró' }); return true; }
          json(200, { ...resumen(m[1], c, ahora()), mensajes: c.mensajes || [], numero: c.numero ? `+${c.numero}` : '', waMe: c.numero ? `https://wa.me/${c.numero}` : '' });
          return true;
        }

        if (req.method === 'GET' && url.pathname === '/panel/api/respuestas') {
          json(200, { respuestas: almacen.ajuste('respuestas') || RESPUESTAS_INICIALES });
          return true;
        }

        if (req.method === 'POST') {
          // Defensa contra peticiones desde otros sitios: exige JSON y una cabecera propia.
          if (req.headers['x-panel'] !== '1' || !String(req.headers['content-type'] || '').includes('application/json')) {
            json(400, { error: 'Petición no válida' }); return true;
          }
          const esArchivo = url.pathname === '/panel/api/archivo';
          const cuerpo = await leerJson(req, esArchivo ? Math.ceil(MAX_BYTES_ARCHIVO * 1.4) + 4096 : 64 * 1024);

          if (url.pathname === '/panel/api/respuestas') {
            const lista = Array.isArray(cuerpo.respuestas) ? cuerpo.respuestas : null;
            if (!lista || lista.length > MAX_RESPUESTAS) { json(400, { error: 'Lista no válida' }); return true; }
            const limpia = lista
              .map((r) => ({ titulo: String(r?.titulo || '').trim().slice(0, 40), texto: String(r?.texto || '').trim().slice(0, 1000) }))
              .filter((r) => r.titulo && r.texto);
            almacen.fijarAjuste('respuestas', limpia);
            json(200, { respuestas: limpia });
            return true;
          }

          const c = typeof cuerpo.id === 'string' ? almacen.buscar(cuerpo.id) : null;
          if (!c) { json(404, { error: 'No existe o ya expiró' }); return true; }

          if (url.pathname === '/panel/api/tomar') {
            if (c.estado !== 'derivado') { json(409, { error: 'La conversación aún está con el asistente' }); return true; }
            c.tomada = cuerpo.tomada !== false;
            c.noLeido = false;
            almacen.guardar();
            json(200, { ok: true, tomada: c.tomada });
            return true;
          }
          if (url.pathname === '/panel/api/nombre') {
            c.nombre = String(cuerpo.nombre || '').trim().slice(0, 80);
            c.nota = String(cuerpo.nota || '').trim().slice(0, 500);
            almacen.guardar();
            json(200, { ok: true, nombre: c.nombre, nota: c.nota });
            return true;
          }
          if (url.pathname === '/panel/api/etapa') {
            if (!ETAPAS.includes(cuerpo.etapa)) { json(400, { error: 'Etapa no válida' }); return true; }
            c.etapa = cuerpo.etapa;
            almacen.guardar();
            json(200, { ok: true, etapa: c.etapa });
            return true;
          }
          if (url.pathname === '/panel/api/seguimiento') {
            const dias = Number(cuerpo.dias);
            if (!Number.isFinite(dias) || dias < 0 || dias > 365) { json(400, { error: 'Plazo no válido' }); return true; }
            c.seguimiento = dias === 0 ? 0 : ahora() + dias * DIA_MS;
            almacen.guardar();
            json(200, { ok: true, seguimiento: c.seguimiento });
            return true;
          }
          if (url.pathname === '/panel/api/pasar') {
            // Traspaso con un clic: el asistente deja de responder y la conversación queda tomada por el equipo.
            if (c.estado !== 'activo') { json(409, { error: 'Solo se puede pasar una conversación que está con el asistente' }); return true; }
            c.estado = 'derivado'; c.historial = []; c.tomada = true; c.noLeido = false;
            c.motivo = 'otro'; c.resumen = 'Un profesional tomó la conversación desde el panel.'; c.derivadaEn = ahora(); c.avisado = true;
            almacen.guardar();
            json(200, { ok: true });
            return true;
          }
          if (url.pathname === '/panel/api/leida') {
            c.noLeido = false; almacen.guardar(); json(200, { ok: true }); return true;
          }
          if (url.pathname === '/panel/api/borrar') {
            almacen.borrar(cuerpo.id); json(200, { ok: true }); return true;
          }
          if (esArchivo) {
            const tipo = String(cuerpo.tipo || '');
            const nombre = String(cuerpo.nombre || 'archivo').replace(/[^\w.\- ()áéíóúñÁÉÍÓÚÑ]/g, '_').slice(0, 80);
            if (!TIPOS_ARCHIVO[tipo]) { json(400, { error: 'Solo se pueden enviar imágenes JPG o PNG y archivos PDF.' }); return true; }
            const datos = Buffer.from(String(cuerpo.datos || ''), 'base64');
            if (!datos.length || datos.length > MAX_BYTES_ARCHIVO) { json(400, { error: 'El archivo está vacío o pesa más de 5 MB.' }); return true; }
            if (!c.numero) { json(409, { error: 'Falta el número del cliente' }); return true; }
            const leyenda = String(cuerpo.leyenda || '').trim().slice(0, 1000);
            try {
              await wa.enviarArchivo(c.numero, { datos, nombre, tipo, leyenda });
            } catch (e) {
              log(`[panel] no se pudo enviar el archivo: ${e.message}`);
              json(502, { error: 'WhatsApp no aceptó el archivo. Si el cliente no escribió en las últimas 24 horas, Meta no permite responderle desde aquí.' });
              return true;
            }
            // El archivo no se guarda: solo queda constancia en la conversación.
            registrar(c, 'equipo', `[Archivo enviado: ${nombre}]${leyenda ? ' ' + leyenda : ''}`, ahora());
            c.estado = 'derivado';
            c.tomada = true; // al responder, el equipo toma la conversación
            c.noLeido = false;
            c.ultimo = ahora();
            almacen.guardar();
            json(200, { ok: true });
            return true;
          }
          if (url.pathname === '/panel/api/responder') {
            const texto = String(cuerpo.texto || '').trim().slice(0, 4000);
            if (!texto) { json(400, { error: 'Escribe un mensaje' }); return true; }
            if (!c.numero) { json(409, { error: 'Falta el número del cliente' }); return true; }
            try {
              await wa.enviarTexto(c.numero, texto);
            } catch (e) {
              log(`[panel] no se pudo enviar: ${e.message}`);
              json(502, { error: 'WhatsApp no aceptó el mensaje. Si el cliente no escribió en las últimas 24 horas, Meta no permite responderle desde aquí.' });
              return true;
            }
            registrar(c, 'equipo', texto, ahora());
            c.estado = 'derivado'; // el agente sigue en silencio mientras el equipo atiende
            c.tomada = true; // al responder, el equipo toma la conversación
            c.noLeido = false;
            c.ultimo = ahora();
            almacen.guardar();
            json(200, { ok: true });
            return true;
          }
        }
        json(404, { error: 'No encontrado' });
      } catch (e) {
        log(`[panel] error: ${e.message}`);
        json(500, { error: 'Error interno' });
      }
      return true;
    }

    enviar(404, 'No encontrado');
    return true;
  };
}
