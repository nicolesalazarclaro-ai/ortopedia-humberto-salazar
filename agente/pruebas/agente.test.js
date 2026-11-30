import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { cargarConfig, validarConfig } from '../config.js';
import { crearAlmacen } from '../almacen.js';
import { crearAgente } from '../conversacion.js';
import { crearServidor, firmaValida } from '../servidor.js';
import { crearClaude } from '../claude.js';
import { TEXTOS } from '../textos.js';

const cfg = cargarConfig({ WHATSAPP_VERIFY_TOKEN: 'tv', META_APP_SECRET: 'sec', NUMERO_EQUIPO: '56911111111' });

function montar(respuestas = []) {
  const enviados = [];
  const llamadasClaude = [];
  const wa = { enviarTexto: async (a, t) => enviados.push([a, t]), marcarLeido: () => {} };
  const claude = { responder: async (h) => { llamadasClaude.push(structuredClone(h)); return respuestas.shift() || { texto: 'ok', derivar: null }; } };
  const almacen = crearAlmacen();
  const agente = crearAgente({ cfg, almacen, wa, claude, log: () => {} });
  let n = 0;
  const msg = (texto, de = '56922222222') => agente.procesarMensaje({ from: de, id: 'm' + n++, type: 'text', text: { body: texto } });
  return { enviados, llamadasClaude, msg, agente, almacen };
}

test('primer mensaje: aviso de privacidad y nada va a Claude', async () => {
  const { enviados, llamadasClaude, msg } = montar();
  await msg('Hola, quiero cotizar un corsé');
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0][1], TEXTOS.aviso);
  assert.equal(llamadasClaude.length, 0);
});

test('sin aceptar, no se llama a Claude; con SÍ continúa', async () => {
  const { enviados, llamadasClaude, msg } = montar([{ texto: 'Perfecto, ¿para quién es?', derivar: null }]);
  await msg('hola');
  await msg('cuánto cuesta?');
  assert.equal(enviados[1][1], TEXTOS.recordatorioConsentimiento);
  await msg('Sí');
  assert.equal(enviados[2][1], TEXTOS.consentimientoOk);
  assert.equal(llamadasClaude.length, 0);
  await msg('un corsé');
  assert.equal(llamadasClaude.length, 1);
  assert.deepEqual(llamadasClaude[0], [{ role: 'user', content: 'un corsé' }]);
  assert.equal(enviados[3][1], 'Perfecto, ¿para quién es?');
});

test('NO borra y no continúa', async () => {
  const { enviados, almacen, msg } = montar();
  await msg('hola'); await msg('no');
  assert.equal(enviados[1][1], TEXTOS.rechazo);
  assert.equal(almacen.tamano(), 0);
});

test('Claude deriva: avisa al cliente y al equipo, luego el agente calla', async () => {
  const { enviados, msg } = montar([{ texto: 'Gracias.', derivar: { motivo: 'cotizacion_lista', resumen: 'Corsé, adulto, Ñuñoa, con indicación' } }]);
  await msg('hola'); await msg('si'); await msg('corsé');
  const aEquipo = enviados.filter(([a]) => a === '56911111111');
  assert.equal(aEquipo.length, 1);
  assert.match(aEquipo[0][1], /wa\.me\/56922222222/);
  assert.equal(enviados.at(-1)[1], TEXTOS.derivado);
  await msg('hola?');
  assert.equal(enviados.at(-1)[1], TEXTOS.yaDerivado);
  const antes = enviados.length;
  await msg('??');
  assert.equal(enviados.length, antes); // solo avisa una vez
});

test('PERSONA deriva sin llamar a Claude', async () => {
  const { enviados, llamadasClaude, msg } = montar();
  await msg('hola'); await msg('si'); await msg('quiero hablar con una persona');
  assert.equal(llamadasClaude.length, 0);
  assert.equal(enviados.at(-1)[1], TEXTOS.derivado);
});

test('BORRAR elimina la conversación', async () => {
  const { enviados, almacen, msg } = montar();
  await msg('hola'); await msg('si');
  await msg('borrar mis datos');
  assert.equal(enviados.at(-1)[1], TEXTOS.borrado);
  assert.equal(almacen.tamano(), 0);
});

test('mensaje repetido por Meta se procesa una sola vez', async () => {
  const { enviados, agente } = montar();
  const m = { from: '56933333333', id: 'dup', type: 'text', text: { body: 'hola' } };
  await agente.procesarMensaje(m); await agente.procesarMensaje(m);
  assert.equal(enviados.length, 1);
});

test('error de Claude: se avisa al cliente sin exponer detalles', async () => {
  const { enviados, agente } = montar();
  const wa = { enviarTexto: async (a, t) => enviados.push([a, t]), marcarLeido() {} };
  const ag = crearAgente({ cfg, almacen: crearAlmacen(), wa, claude: { responder: async () => { throw new Error('boom'); } }, log: () => {} });
  const m = (t, i) => ag.procesarMensaje({ from: '56944444444', id: i, type: 'text', text: { body: t } });
  await m('hola', '1'); await m('si', '2'); await m('corsé', '3');
  assert.equal(enviados.at(-1)[1], TEXTOS.falla);
});

test('límite por hora deriva', async () => {
  const c2 = { ...cfg, maxMensajesPorHora: 2 };
  const enviados = [];
  const wa = { enviarTexto: async (a, t) => enviados.push([a, t]), marcarLeido() {} };
  const ag = crearAgente({ cfg: c2, almacen: crearAlmacen(), wa, claude: { responder: async () => ({ texto: 'ok', derivar: null }) }, log: () => {} });
  let i = 0;
  const m = (t) => ag.procesarMensaje({ from: '56955555555', id: 'x' + i++, type: 'text', text: { body: t } });
  await m('hola'); await m('si'); await m('a'); await m('b'); await m('c');
  assert.equal(enviados.at(-1)[1], TEXTOS.limite);
});

test('imagen o audio tras aceptar: deriva y avisa', async () => {
  const { enviados, agente, msg } = montar();
  await msg('hola'); await msg('si');
  await agente.procesarMensaje({ from: '56922222222', id: 'img1', type: 'image' });
  assert.equal(enviados.at(-1)[1], TEXTOS.noTexto);
});

test('firma HMAC válida e inválida', () => {
  const cuerpo = Buffer.from('{"a":1}');
  const f = 'sha256=' + createHmac('sha256', 'sec').update(cuerpo).digest('hex');
  assert.equal(firmaValida(cuerpo, f, 'sec'), true);
  assert.equal(firmaValida(cuerpo, f.slice(0, -1) + '0', 'sec'), false);
  assert.equal(firmaValida(cuerpo, undefined, 'sec'), false);
  assert.equal(firmaValida(cuerpo, f, ''), false);
});

test('servidor: verificación de Meta, firma y recepción', async () => {
  const recibidos = [];
  const srv = crearServidor({ cfg, agente: { procesarPayload: async (p) => recibidos.push(p) } });
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    let r = await fetch(`${base}/webhook?hub.mode=subscribe&hub.verify_token=tv&hub.challenge=123`);
    assert.equal(r.status, 200); assert.equal(await r.text(), '123');
    r = await fetch(`${base}/webhook?hub.mode=subscribe&hub.verify_token=malo&hub.challenge=123`);
    assert.equal(r.status, 403);
    const cuerpo = JSON.stringify({ object: 'whatsapp_business_account', entry: [] });
    r = await fetch(`${base}/webhook`, { method: 'POST', body: cuerpo, headers: { 'x-hub-signature-256': 'sha256=00' } });
    assert.equal(r.status, 401);
    const f = 'sha256=' + createHmac('sha256', 'sec').update(cuerpo).digest('hex');
    r = await fetch(`${base}/webhook`, { method: 'POST', body: cuerpo, headers: { 'x-hub-signature-256': f } });
    assert.equal(r.status, 200);
    await new Promise((x) => setTimeout(x, 20));
    assert.equal(recibidos.length, 1);
    assert.equal((await fetch(`${base}/salud`)).status, 200);
    const priv = await fetch(`${base}/privacidad`);
    assert.equal(priv.status, 200);
    assert.match(await priv.text(), /Política de privacidad/);
  } finally { srv.close(); }
});

test('cliente de Claude: lee texto y herramienta de derivación', async () => {
  const falso = async (url, init) => {
    const b = JSON.parse(init.body);
    assert.ok(b.system.includes('No inventes'));
    assert.equal(b.tools[0].name, 'derivar_a_persona');
    return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'Hola' }, { type: 'tool_use', name: 'derivar_a_persona', input: { motivo: 'otro', resumen: 'x' } }] }) };
  };
  const c = crearClaude({ ...cfg, anthropicKey: 'k' }, falso);
  const r = await c.responder([{ role: 'user', content: 'hola' }]);
  assert.equal(r.texto, 'Hola'); assert.equal(r.derivar.motivo, 'otro');
});

test('las claves pegadas con espacios, saltos de línea o comillas se limpian', () => {
  const c = cargarConfig({ META_APP_SECRET: '  "abc123"\n', WHATSAPP_TOKEN: 'tok\n', ANTHROPIC_API_KEY: ' k ' });
  assert.equal(c.appSecret, 'abc123');
  assert.equal(c.tokenWhatsApp, 'tok');
  assert.equal(c.anthropicKey, 'k');
});

test('validarConfig exige variables en producción', () => {
  assert.throws(() => validarConfig(cargarConfig({}), true), /WHATSAPP_VERIFY_TOKEN/);
  assert.deepEqual(validarConfig(cargarConfig({ SIMULACION: '1', WHATSAPP_VERIFY_TOKEN: 'a', META_APP_SECRET: 'b' }), true), []);
});

// ---- Persistencia cifrada y panel del equipo ----
import { mkdtempSync, readFileSync as leer } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cifrar, descifrar, claveValida } from '../persistencia.js';
import { crearPanel } from '../panel.js';

const CLAVE = 'a'.repeat(64);

test('cifrado: ida y vuelta, y la clave equivocada falla', () => {
  assert.equal(claveValida(CLAVE), true);
  assert.equal(claveValida('corta'), false);
  const t = cifrar({ hola: 'mundo' }, CLAVE);
  assert.ok(!t.includes('mundo'));
  assert.deepEqual(descifrar(t, CLAVE), { hola: 'mundo' });
  assert.throws(() => descifrar(t, 'b'.repeat(64)));
});

test('almacén persistente: sobrevive a un reinicio, no deja texto plano y expira a los 30 días', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'alm-'));
  const archivo = join(dir, 'c.json');
  let t = 1_000_000;
  const a1 = crearAlmacen({ archivo, clave: CLAVE, ahora: () => t, log: () => {} });
  const c = a1.obtener('abc'); c.estado = 'derivado'; c.numero = '56912345678'; c.mensajes = [{ de: 'cliente', texto: 'tengo escoliosis', ts: t }];
  a1.vaciar();
  const crudo = leer(archivo, 'utf8');
  assert.ok(!crudo.includes('escoliosis') && !crudo.includes('56912345678'));
  const a2 = crearAlmacen({ archivo, clave: CLAVE, ahora: () => t, log: () => {} });
  assert.equal(a2.buscar('abc').mensajes[0].texto, 'tengo escoliosis');
  t += 29 * 24 * 3600 * 1000;
  assert.ok(a2.buscar('abc'));
  t += 2 * 24 * 3600 * 1000;
  assert.equal(a2.buscar('abc'), null);
  assert.throws(() => crearAlmacen({ archivo, clave: 'b'.repeat(64), log: () => {} }));
});

test('la conversación registra mensajes y deriva con alerta', async () => {
  const { msg, almacen } = montar([{ texto: 'Gracias.', derivar: { motivo: 'cotizacion_lista', resumen: 'Corsé, adulto' } }]);
  await msg('hola'); await msg('si'); await msg('corsé');
  const [{ c }] = almacen.listar();
  assert.equal(c.estado, 'derivado');
  assert.equal(c.noLeido, true);
  assert.equal(c.numero, '56922222222');
  assert.ok(c.mensajes.some((m) => m.de === 'cliente' && m.texto === 'corsé'));
  assert.ok(!c.mensajes.some((m) => m.texto === 'hola'), 'el primer mensaje no se guarda antes del consentimiento');
});

async function conPanel(fn, extra = {}) {
  const enviados = [];
  const wa = { enviarTexto: async (a, t) => { if (extra.falla) throw new Error('131047'); enviados.push([a, t]); }, marcarLeido() {} };
  const almacen = crearAlmacen({ log: () => {} });
  const cfgP = { ...cfg, panelClave: 'secreta' };
  const panel = crearPanel({ cfg: cfgP, almacen, wa, log: () => {} });
  const srv = crearServidor({ cfg: cfgP, agente: { procesarPayload: async () => {} }, panel });
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const auth = { Authorization: 'Basic ' + Buffer.from('equipo:secreta').toString('base64') };
  try { await fn({ base, auth, almacen, enviados }); } finally { srv.close(); }
}

test('panel: exige contraseña y no existe sin PANEL_CLAVE', async () => {
  await conPanel(async ({ base, auth }) => {
    assert.equal((await fetch(`${base}/panel`)).status, 401);
    assert.equal((await fetch(`${base}/panel/api/conversaciones`, { headers: { Authorization: 'Basic ' + Buffer.from('x:mala').toString('base64') } })).status, 401);
    const r = await fetch(`${base}/panel`, { headers: auth });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  });
  const srv = crearServidor({ cfg, agente: {}, panel: crearPanel({ cfg, almacen: crearAlmacen({ log: () => {} }), wa: {} }) });
  await new Promise((r) => srv.listen(0, r));
  try { assert.equal((await fetch(`http://127.0.0.1:${srv.address().port}/panel`)).status, 404); } finally { srv.close(); }
});

test('panel: lista, abre, responde por el mismo número y exige cabecera en POST', async () => {
  await conPanel(async ({ base, auth, almacen, enviados }) => {
    const id = 'abcdef0123456789';
    const c = almacen.obtener(id);
    Object.assign(c, { estado: 'derivado', numero: '56922222222', noLeido: true, motivo: 'pide_persona', resumen: 'x', mensajes: [{ de: 'cliente', texto: '<img src=x onerror=alert(1)>', ts: Date.now() }] });
    let r = await (await fetch(`${base}/panel/api/conversaciones`, { headers: auth })).json();
    assert.equal(r.sinLeer, 1);
    assert.ok(!JSON.stringify(r).includes('56922222222'), 'la lista no expone el número completo');
    const det = await (await fetch(`${base}/panel/api/conversacion/${id}`, { headers: auth })).json();
    assert.equal(det.ventanaAbierta, true);
    const post = (ruta, cuerpo, extra = {}) => fetch(`${base}${ruta}`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json', ...extra }, body: JSON.stringify(cuerpo) });
    assert.equal((await post('/panel/api/responder', { id, texto: 'Hola, soy del equipo' })).status, 400); // sin X-Panel
    assert.equal((await post('/panel/api/responder', { id, texto: 'Hola, soy del equipo' }, { 'X-Panel': '1' })).status, 200);
    assert.deepEqual(enviados, [['56922222222', 'Hola, soy del equipo']]);
    assert.equal(almacen.buscar(id).noLeido, false);
    assert.equal(almacen.buscar(id).mensajes.at(-1).de, 'equipo');
    assert.equal((await post('/panel/api/borrar', { id }, { 'X-Panel': '1' })).status, 200);
    assert.equal(almacen.buscar(id), null);
  });
});

test('panel: si WhatsApp rechaza el envío, avisa y no registra el mensaje', async () => {
  await conPanel(async ({ base, auth, almacen }) => {
    const id = 'abcdef0123456789';
    Object.assign(almacen.obtener(id), { estado: 'derivado', numero: '56922222222', mensajes: [] });
    const r = await fetch(`${base}/panel/api/responder`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json', 'X-Panel': '1' }, body: JSON.stringify({ id, texto: 'hola' }) });
    assert.equal(r.status, 502);
    assert.equal(almacen.buscar(id).mensajes.length, 0);
  }, { falla: true });
});

test('panel: bloquea tras demasiados intentos fallidos', async () => {
  await conPanel(async ({ base }) => {
    const mala = { Authorization: 'Basic ' + Buffer.from('x:mala').toString('base64') };
    let ultimo = 0;
    for (let i = 0; i < 7; i++) ultimo = (await fetch(`${base}/panel`, { headers: mala })).status;
    assert.equal(ultimo, 429);
  });
});

// ---- Etapa 2: archivos y respuestas rápidas ----
import { crearWhatsApp } from '../whatsapp.js';

test('WhatsApp: sube el archivo y luego lo envía como imagen o documento', async () => {
  const llamadas = [];
  const falso = async (url, init) => {
    llamadas.push({ url, init });
    return { ok: true, json: async () => (url.endsWith('/media') ? { id: 'MEDIA1' } : { messages: [{ id: 'w1' }] }) };
  };
  const wa = crearWhatsApp({ ...cfg, tokenWhatsApp: 't', phoneNumberId: '99', graphBase: 'https://g', graphVersion: 'v1' }, falso);
  await wa.enviarArchivo('56922222222', { datos: Buffer.from('%PDF-1.4'), nombre: 'cotizacion.pdf', tipo: 'application/pdf', leyenda: 'Tu cotización' });
  assert.equal(llamadas[0].url, 'https://g/v1/99/media');
  assert.ok(llamadas[0].init.body instanceof FormData);
  const cuerpo = JSON.parse(llamadas[1].init.body);
  assert.equal(cuerpo.type, 'document');
  assert.deepEqual(cuerpo.document, { id: 'MEDIA1', filename: 'cotizacion.pdf', caption: 'Tu cotización' });
  await wa.enviarArchivo('56922222222', { datos: Buffer.from('x'), nombre: 'f.png', tipo: 'image/png' });
  assert.equal(JSON.parse(llamadas[3].init.body).type, 'image');
  await assert.rejects(wa.enviarArchivo('1', { datos: Buffer.from('x'), nombre: 'a.exe', tipo: 'application/x-msdownload' }), /no permitido/);
});

test('panel: envía archivos permitidos, rechaza otros y guarda respuestas rápidas', async () => {
  const archivos = [];
  const wa = { enviarTexto: async () => {}, enviarArchivo: async (a, f) => archivos.push([a, f.nombre, f.tipo, f.datos.length]) };
  const almacen = crearAlmacen({ log: () => {} });
  const cfgP = { ...cfg, panelClave: 'secreta' };
  const srv = crearServidor({ cfg: cfgP, agente: {}, panel: crearPanel({ cfg: cfgP, almacen, wa, log: () => {} }) });
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const h = { Authorization: 'Basic ' + Buffer.from('e:secreta').toString('base64'), 'Content-Type': 'application/json', 'X-Panel': '1' };
  const post = (ruta, c) => fetch(`${base}${ruta}`, { method: 'POST', headers: h, body: JSON.stringify(c) });
  try {
    const id = 'abcdef0123456789';
    Object.assign(almacen.obtener(id), { estado: 'derivado', numero: '56922222222', mensajes: [] });
    const b64 = Buffer.from('%PDF-1.4 hola').toString('base64');
    assert.equal((await post('/panel/api/archivo', { id, nombre: 'cot.pdf', tipo: 'application/pdf', datos: b64 })).status, 200);
    assert.deepEqual(archivos[0].slice(0, 3), ['56922222222', 'cot.pdf', 'application/pdf']);
    assert.match(almacen.buscar(id).mensajes.at(-1).texto, /Archivo enviado: cot\.pdf/);
    assert.equal((await post('/panel/api/archivo', { id, nombre: 'v.exe', tipo: 'application/x-msdownload', datos: b64 })).status, 400);
    assert.equal((await post('/panel/api/archivo', { id, nombre: 'vacio.pdf', tipo: 'application/pdf', datos: '' })).status, 400);
    assert.equal(archivos.length, 1);
    const ini = await (await fetch(`${base}/panel/api/respuestas`, { headers: h })).json();
    assert.ok(ini.respuestas.length >= 3);
    const g = await (await post('/panel/api/respuestas', { respuestas: [{ titulo: ' Hola ', texto: 'Texto' }, { titulo: '', texto: 'sin título' }] })).json();
    assert.deepEqual(g.respuestas, [{ titulo: 'Hola', texto: 'Texto' }]);
    assert.deepEqual((await (await fetch(`${base}/panel/api/respuestas`, { headers: h })).json()).respuestas, g.respuestas);
  } finally { srv.close(); }
});

test('panel: rojo "por atender" hasta que el equipo toma la conversación, luego verde', async () => {
  await conPanel(async ({ base, auth, almacen }) => {
    const id = 'abcdef0123456789';
    Object.assign(almacen.obtener(id), { estado: 'derivado', numero: '56922222222', mensajes: [{ de: 'cliente', texto: 'hola', ts: Date.now() }], noLeido: true });
    const post = (ruta, c) => fetch(`${base}${ruta}`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json', 'X-Panel': '1' }, body: JSON.stringify(c) });
    const lista = async () => (await (await fetch(`${base}/panel/api/conversaciones`, { headers: auth })).json());
    let r = await lista();
    assert.equal(r.sinLeer, 1);
    assert.equal(r.conversaciones[0].porAtender, true);
    assert.equal(r.conversaciones[0].tomada, false);
    // abrirla y marcarla leída NO la toma: sigue en rojo
    await post('/panel/api/leida', { id });
    assert.equal((await lista()).conversaciones[0].porAtender, true);
    // tomarla la pone en verde
    assert.equal((await post('/panel/api/tomar', { id, tomada: true })).status, 200);
    r = await lista();
    assert.equal(r.sinLeer, 0);
    assert.equal(r.conversaciones[0].tomada, true);
    assert.equal(r.conversaciones[0].porAtender, false);
    // dejarla sin tomar vuelve a rojo
    await post('/panel/api/tomar', { id, tomada: false });
    assert.equal((await lista()).conversaciones[0].porAtender, true);
    // responder también la toma
    assert.equal((await post('/panel/api/responder', { id, texto: 'Hola' })).status, 200);
    assert.equal((await lista()).conversaciones[0].tomada, true);
    // guardar nombre y nota del cliente
    assert.equal((await post('/panel/api/nombre', { id, nombre: '  María González ', nota: 'Corsé' })).status, 200);
    const conN = await (await fetch(`${base}/panel/api/conversacion/${id}`, { headers: auth })).json();
    assert.equal(conN.nombre, 'María González');
    assert.equal(conN.nota, 'Corsé');

    // etapas, seguimiento y búsqueda
    assert.equal((await post('/panel/api/etapa', { id, etapa: 'inventada' })).status, 400);
    assert.equal((await post('/panel/api/etapa', { id, etapa: 'cotizando' })).status, 200);
    assert.equal((await post('/panel/api/seguimiento', { id, dias: 3 })).status, 200);
    assert.equal((await post('/panel/api/seguimiento', { id, dias: 500 })).status, 400);
    assert.ok(almacen.buscar(id).seguimiento > Date.now());
    almacen.buscar(id).seguimiento = Date.now() - 1000; // plazo cumplido
    let f = await (await fetch(`${base}/panel/api/conversaciones?etapa=cotizando`, { headers: auth })).json();
    assert.equal(f.conversaciones.length, 1);
    f = await (await fetch(`${base}/panel/api/conversaciones?etapa=cerrado`, { headers: auth })).json();
    assert.equal(f.conversaciones.length, 0);
    f = await (await fetch(`${base}/panel/api/conversaciones?seguimiento=1`, { headers: auth })).json();
    assert.equal(f.conversaciones.length, 1);
    assert.equal(f.seguimientosVencidos, 1);
    f = await (await fetch(`${base}/panel/api/conversaciones?q=${encodeURIComponent('maría')}`, { headers: auth })).json();
    assert.equal(f.conversaciones.length, 1);
    f = await (await fetch(`${base}/panel/api/conversaciones?q=2222`, { headers: auth })).json();
    assert.equal(f.conversaciones.length, 1);
    f = await (await fetch(`${base}/panel/api/conversaciones?q=zzzz`, { headers: auth })).json();
    assert.equal(f.conversaciones.length, 0);
    // traspaso con un clic: solo si está con el asistente
    assert.equal((await post('/panel/api/pasar', { id })).status, 409);
    const idP = 'fedcba9876543210';
    Object.assign(almacen.obtener(idP), { estado: 'activo', numero: '56933333333', mensajes: [{ de: 'cliente', texto: 'hola', ts: Date.now() }] });
    assert.equal((await post('/panel/api/pasar', { id: idP })).status, 200);
    assert.equal(almacen.buscar(idP).estado, 'derivado');
    assert.equal(almacen.buscar(idP).tomada, true);

    // una conversación con el asistente no se puede tomar
    const id2 = 'abcdef0123456780';
    Object.assign(almacen.obtener(id2), { estado: 'activo', numero: '56933333333', mensajes: [{ de: 'cliente', texto: 'x', ts: Date.now() }] });
    assert.equal((await post('/panel/api/tomar', { id: id2 })).status, 409);
  });
});

test('al derivar, la conversación queda sin tomar (roja)', async () => {
  const { msg, almacen } = montar([{ texto: 'Gracias.', derivar: { motivo: 'pide_persona', resumen: 'x' } }]);
  await msg('hola'); await msg('si'); await msg('corsé');
  const [{ c }] = almacen.listar();
  assert.equal(c.tomada, false);
});
