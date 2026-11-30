// Servidor webhook de WhatsApp. Solo usa módulos de Node (sin dependencias).
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cargarConfig, validarConfig } from './config.js';
import { crearAlmacen } from './almacen.js';
import { crearWhatsApp } from './whatsapp.js';
import { crearClaude } from './claude.js';
import { crearAgente } from './conversacion.js';
import { crearPanel } from './panel.js';
import { claveValida } from './persistencia.js';

const MAX_CUERPO = 256 * 1024;
const PRIVACIDAD = readFileSync(new URL('./privacidad.html', import.meta.url));

export function firmaValida(cuerpoCrudo, cabecera, appSecret) {
  if (!cabecera || !appSecret || !cabecera.startsWith('sha256=')) return false;
  const esperada = createHmac('sha256', appSecret).update(cuerpoCrudo).digest('hex');
  const recibida = cabecera.slice(7);
  const a = Buffer.from(esperada);
  const b = Buffer.from(recibida);
  return a.length === b.length && timingSafeEqual(a, b);
}

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    const partes = [];
    let total = 0;
    req.on('data', (d) => {
      total += d.length;
      if (total > MAX_CUERPO) { reject(new Error('cuerpo demasiado grande')); req.destroy(); return; }
      partes.push(d);
    });
    req.on('end', () => resolve(Buffer.concat(partes)));
    req.on('error', reject);
  });
}

export function crearServidor({ cfg, agente, panel }) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (panel && (await panel(req, res, url))) return;
    const responder = (codigo, texto = '') => { res.writeHead(codigo, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(texto); };

    if (req.method === 'GET' && url.pathname === '/salud') return responder(200, 'ok');

    // Política de privacidad pública (la exige Meta para publicar la app)
    if (req.method === 'GET' && url.pathname === '/privacidad') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(PRIVACIDAD);
    }

    if (url.pathname !== '/webhook') return responder(404);

    // Verificación de Meta al registrar el webhook
    if (req.method === 'GET') {
      const ok = url.searchParams.get('hub.mode') === 'subscribe' &&
        cfg.tokenVerificacion && url.searchParams.get('hub.verify_token') === cfg.tokenVerificacion;
      return ok ? responder(200, url.searchParams.get('hub.challenge') || '') : responder(403);
    }

    if (req.method === 'POST') {
      let cuerpo;
      try { cuerpo = await leerCuerpo(req); } catch { return responder(413); }
      if (!firmaValida(cuerpo, req.headers['x-hub-signature-256'], cfg.appSecret)) {
        // Solo la longitud de la clave (una clave de app de Meta tiene 32 caracteres): nunca su contenido.
        console.log(`firma inválida: la clave configurada tiene ${cfg.appSecret.length} caracteres (se esperan 32)`);
        return responder(401);
      }
      let payload;
      try { payload = JSON.parse(cuerpo.toString('utf8')); } catch { return responder(400); }
      responder(200); // Meta exige respuesta rápida; el procesamiento sigue en segundo plano
      agente.procesarPayload(payload).catch((e) => console.log('error procesando payload:', e.message));
      return;
    }
    responder(405);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cfg = cargarConfig();
  const faltan = validarConfig(cfg);
  if (faltan.length) console.warn('Aviso: faltan variables de entorno:', faltan.join(', '));
  let archivo = '';
  if (cfg.directorioDatos) {
    if (!claveValida(cfg.claveCifrado)) {
      console.error('CLAVE_CIFRADO debe tener 64 caracteres hexadecimales: no se guardarán conversaciones en disco.');
    } else {
      archivo = `${cfg.directorioDatos.replace(/\/$/, '')}/conversaciones.cifrado.json`;
    }
  } else {
    console.warn('Sin DIRECTORIO_DATOS: las conversaciones viven solo en memoria y se pierden al reiniciar.');
  }
  const almacen = crearAlmacen({ horasRetencion: cfg.horasRetencion, archivo, clave: archivo ? cfg.claveCifrado : '' });
  const wa = crearWhatsApp(cfg);
  const agente = crearAgente({ cfg, almacen, wa, claude: crearClaude(cfg) });
  const panel = crearPanel({ cfg, almacen, wa });
  if (!cfg.panelClave) console.warn('Sin PANEL_CLAVE: el panel del equipo está apagado.');
  for (const senal of ['SIGTERM', 'SIGINT']) process.on(senal, () => { almacen.vaciar(); process.exit(0); });
  crearServidor({ cfg, agente, panel }).listen(cfg.puerto, () => console.log(`Webhook escuchando en el puerto ${cfg.puerto}`));
}
