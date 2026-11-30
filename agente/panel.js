// Panel del equipo: ver conversaciones, recibir la alerta de derivación y responder por el mismo
// número oficial. Protegido con contraseña (HTTP Basic). Sin dependencias.
import { readFileSync } from 'node:fs';
import { timingSafeEqual, createHash } from 'node:crypto';
import { registrar } from './conversacion.js';

const ARCHIVOS = {
  '/panel': ['panel/index.html', 'text/html; charset=utf-8'],
  '/panel/app.js': ['panel/app.js', 'text/javascript; charset=utf-8'],
  '/panel/estilo.css': ['panel/estilo.css', 'text/css; charset=utf-8'],
};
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

function resumen(id, c, ahora) {
  const ult = c.mensajes?.length ? c.mensajes[c.mensajes.length - 1] : null;
  const ultCliente = [...(c.mensajes || [])].reverse().find((m) => m.de === 'cliente');
  return {
    id,
    estado: c.estado,
    noLeido: Boolean(c.noLeido),
    motivo: c.motivo || '',
    resumen: c.resumen || '',
    ultimo: ult ? { de: ult.de, texto: ult.texto.slice(0, 120), ts: ult.ts } : null,
    actividad: c.ultimo,
    ventanaAbierta: Boolean(ultCliente && ahora - ultCliente.ts < VENTANA_24H),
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
          const lista = almacen.listar()
            .filter(({ c }) => c.estado === 'derivado' || (c.mensajes && c.mensajes.length))
            .map(({ id, c }) => resumen(id, c, t))
            .sort((a, b) => (b.noLeido - a.noLeido) || (b.actividad - a.actividad));
          json(200, { conversaciones: lista, sinLeer: lista.filter((x) => x.noLeido).length, retencionDias: Math.round(cfg.horasRetencion / 24) });
          return true;
        }
        const m = url.pathname.match(/^\/panel\/api\/conversacion\/([0-9a-f]{16})$/);
        if (req.method === 'GET' && m) {
          const c = almacen.buscar(m[1]);
          if (!c) { json(404, { error: 'No existe o ya expiró' }); return true; }
          json(200, { ...resumen(m[1], c, ahora()), mensajes: c.mensajes || [], numero: c.numero ? `+${c.numero}` : '', waMe: c.numero ? `https://wa.me/${c.numero}` : '' });
          return true;
        }

        if (req.method === 'POST') {
          // Defensa contra peticiones desde otros sitios: exige JSON y una cabecera propia.
          if (req.headers['x-panel'] !== '1' || !String(req.headers['content-type'] || '').includes('application/json')) {
            json(400, { error: 'Petición no válida' }); return true;
          }
          const cuerpo = await leerJson(req);
          const c = typeof cuerpo.id === 'string' ? almacen.buscar(cuerpo.id) : null;
          if (!c) { json(404, { error: 'No existe o ya expiró' }); return true; }

          if (url.pathname === '/panel/api/leida') {
            c.noLeido = false; almacen.guardar(); json(200, { ok: true }); return true;
          }
          if (url.pathname === '/panel/api/borrar') {
            almacen.borrar(cuerpo.id); json(200, { ok: true }); return true;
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
