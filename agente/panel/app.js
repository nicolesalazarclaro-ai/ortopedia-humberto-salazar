// Panel del equipo. Todo el texto de clientes se inserta con textContent (nunca como HTML).
const $ = (id) => document.getElementById(id);
const estado = { abierta: null, sinLeerPrevio: 0, primera: true, ultimoCuerpo: '' };
let audio = null;
const ETAPAS = { nuevo: 'Nuevo', cotizando: 'Cotizando', esperando_pago: 'Esperando pago', cerrado: 'Cerrado' };
const filtro = { q: '', etapa: '', seguimiento: false };
const fechaCorta = (ts) => new Date(ts).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });

async function api(ruta, cuerpo) {
  const opciones = cuerpo
    ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Panel': '1' }, body: JSON.stringify(cuerpo) }
    : {};
  const r = await fetch(ruta, { cache: 'no-store', ...opciones });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(datos.error || 'Error de conexión');
  return datos;
}

const hora = (ts) => new Date(ts).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });
// Rojo: debe pasar a un profesional y nadie la tomó. Verde: ya la tomó alguien del equipo.
const etiquetaTexto = (c) => (c.porAtender ? 'Por atender' : c.tomada ? 'Con un profesional' : 'Con el asistente');
const etiquetaClase = (c) => (c.porAtender ? ' rojo' : c.tomada ? ' verde' : '');
const MOTIVOS = { pide_persona: 'Pidió hablar con una persona', cotizacion_lista: 'Cotización lista', urgencia: 'Posible urgencia', otro: 'Requiere atención' };

function pitar() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(); const g = audio.createGain();
    o.connect(g); g.connect(audio.destination); o.frequency.value = 660; g.gain.value = 0.08;
    o.start(); o.stop(audio.currentTime + 0.25);
  } catch { /* sin audio */ }
}

function avisar(n) {
  pitar();
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Derivación pendiente', { body: n === 1 ? 'Hay 1 conversación esperando a una persona.' : `Hay ${n} conversaciones esperando a una persona.` });
  }
}

function pintarLista(datos) {
  const items = $('items');
  items.replaceChildren();
  $('vacio').hidden = datos.conversaciones.length > 0;
  $('nota-retencion').textContent = `Las conversaciones se borran solas ${datos.retencionDias} días después del último mensaje.`;
  for (const c of datos.conversaciones) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'item' + (c.porAtender ? ' alerta' : '') + (c.tomada ? ' tomada' : '') + (c.id === estado.abierta ? ' activa' : '');
    const l1 = document.createElement('div'); l1.className = 'linea1';
    const nombre = document.createElement('span'); nombre.textContent = c.nombre || c.numeroParcial || 'Cliente';
    const et2 = document.createElement('span'); et2.className = 'etapa'; et2.textContent = ETAPAS[c.etapa] || '';
    const et = document.createElement('span'); et.className = 'etiqueta' + etiquetaClase(c);
    et.textContent = etiquetaTexto(c);
    if (c.tomada && c.noLeido) { const p = document.createElement('span'); p.className = 'punto'; p.title = 'Mensaje nuevo del cliente'; et.append(p); }
    l1.append(nombre, et);
    const avisos = [];
    if (c.seguimientoVencido) avisos.push('⏰ Seguimiento pendiente');
    else if (c.sinRespuesta) avisos.push('Sin respuesta del cliente');
    const l2 = document.createElement('div'); l2.className = 'linea2';
    l2.textContent = c.ultimo ? c.ultimo.texto : (MOTIVOS[c.motivo] || c.resumen || '');
    b.append(l1, l2);
    const l3 = document.createElement('div'); l3.className = 'linea3';
    l3.append(et2);
    if (avisos.length) { const av = document.createElement('span'); av.className = 'seg'; av.textContent = avisos[0]; l3.append(av); }
    b.append(l3);
    b.addEventListener('click', () => abrir(c.id));
    li.append(b); items.append(li);
  }
  const sv = datos.seguimientosVencidos || 0;
  $('aviso-seg').hidden = sv === 0;
  $('aviso-seg').textContent = sv === 1 ? '⏰ 1 seguimiento pendiente' : `⏰ ${sv} seguimientos pendientes`;
  const n = datos.sinLeer;
  $('contador').hidden = n === 0; $('contador').textContent = n;
  document.title = (n ? `(${n}) ` : '') + 'Panel de conversaciones';
  if (!estado.primera && n > estado.sinLeerPrevio) avisar(n);
  estado.sinLeerPrevio = n; estado.primera = false;
}

function consulta() {
  const p = new URLSearchParams();
  if (filtro.q) p.set('q', filtro.q);
  if (filtro.etapa) p.set('etapa', filtro.etapa);
  if (filtro.seguimiento) p.set('seguimiento', '1');
  const s = p.toString(); return s ? `?${s}` : '';
}

function pintarChips() {
  const caja = $('chips'); caja.replaceChildren();
  const opciones = [['', 'Todas'], ...Object.entries(ETAPAS), ['seg', '⏰ Seguimientos']];
  for (const [valor, texto] of opciones) {
    const activo = valor === 'seg' ? filtro.seguimiento : (!filtro.seguimiento && filtro.etapa === valor);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (activo ? ' on' : ''); b.textContent = texto;
    b.setAttribute('aria-pressed', activo);
    b.addEventListener('click', () => { filtro.seguimiento = valor === 'seg'; filtro.etapa = valor === 'seg' ? '' : valor; pintarChips(); refrescarLista(); });
    caja.append(b);
  }
}
let temporizador = null;
$('buscar').addEventListener('input', (e) => { clearTimeout(temporizador); temporizador = setTimeout(() => { filtro.q = e.target.value.trim(); refrescarLista(); }, 300); });
pintarChips();

async function refrescarLista() {
  try { pintarLista(await api('/panel/api/conversaciones' + consulta())); } catch (e) { /* se reintenta */ }
  if (estado.abierta) refrescarChat(false);
}

async function abrir(id) {
  estado.abierta = id; estado.ultimoCuerpo = '';
  $('vista').classList.add('con-chat'); $('detalle').hidden = false;
  await refrescarChat(true);
}

async function refrescarChat(forzar) {
  try {
    const c = await api(`/panel/api/conversacion/${estado.abierta}`);
    const huella = JSON.stringify([c.mensajes.length, c.noLeido, c.ventanaAbierta, c.estado, c.tomada, c.nombre, c.nota, c.etapa, c.seguimiento]);
    if (!forzar && huella === estado.ultimoCuerpo) return;
    estado.ultimoCuerpo = huella;
    $('chat-numero').textContent = c.nombre ? `${c.nombre} · ${c.numero}` : (c.numero || 'Cliente');
    if (forzar || document.activeElement !== $('in-nombre') && document.activeElement !== $('in-nota')) { $('in-nombre').value = c.nombre || ''; $('in-nota').value = c.nota || ''; }
    const et = $('chat-estado');
    et.textContent = etiquetaTexto(c);
    et.className = 'etiqueta' + etiquetaClase(c);
    const bt = $('btn-tomar');
    bt.hidden = c.estado !== 'derivado';
    bt.textContent = c.tomada ? 'Dejar sin tomar' : 'Tomar conversación';
    bt.classList.toggle('tomar', !c.tomada); bt.classList.toggle('secundario', c.tomada);
    estado.tomadaActual = c.tomada;
    $('btn-pasar').hidden = c.estado !== 'activo';
    $('sel-etapa').value = c.etapa;
    $('sel-seg').value = '';
    $('seg-info').textContent = c.seguimiento ? `Seguimiento: ${fechaCorta(c.seguimiento)}${c.seguimientoVencido ? ' (vencido)' : ''}` : (c.sinRespuesta ? 'El cliente no ha respondido hace más de 24 h' : '');
    const wame = $('chat-wame'); if (c.waMe) wame.href = c.waMe; else wame.removeAttribute('href');
    $('chat-resumen').textContent = c.resumen ? `${MOTIVOS[c.motivo] || 'Derivación'}: ${c.resumen}` : '';
    const caja = $('mensajes'); const abajo = caja.scrollHeight - caja.scrollTop - caja.clientHeight < 60;
    caja.replaceChildren();
    for (const m of c.mensajes) {
      const d = document.createElement('div'); d.className = `burbuja ${m.de}`;
      d.textContent = m.texto;
      const s = document.createElement('small');
      s.textContent = `${m.de === 'cliente' ? 'Cliente' : m.de === 'equipo' ? 'Equipo' : 'Asistente'} · ${hora(m.ts)}`;
      d.append(s); caja.append(d);
    }
    if (forzar || abajo) caja.scrollTop = caja.scrollHeight;
    $('aviso-ventana').hidden = c.ventanaAbierta;
    if (c.noLeido) { await api('/panel/api/leida', { id: estado.abierta }); refrescarLista(); }
  } catch (e) {
    $('error').textContent = e.message; $('error').hidden = false;
  }
}

$('form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const texto = $('texto').value.trim(); if (!texto || !estado.abierta) return;
  $('btn-enviar').disabled = true; $('error').hidden = true;
  try {
    await api('/panel/api/responder', { id: estado.abierta, texto });
    $('texto').value = ''; await refrescarChat(true); refrescarLista();
  } catch (e) { $('error').textContent = e.message; $('error').hidden = false; }
  $('btn-enviar').disabled = false;
});

$('btn-tomar').addEventListener('click', async () => {
  if (!estado.abierta) return;
  try { await api('/panel/api/tomar', { id: estado.abierta, tomada: !estado.tomadaActual }); await refrescarChat(true); refrescarLista(); }
  catch (e) { $('error').textContent = e.message; $('error').hidden = false; }
});

$('form-nombre').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (!estado.abierta) return;
  try { await api('/panel/api/nombre', { id: estado.abierta, nombre: $('in-nombre').value, nota: $('in-nota').value }); await refrescarChat(true); refrescarLista(); }
  catch (e) { $('error').textContent = e.message; $('error').hidden = false; }
});

async function accion(ruta, cuerpo) {
  if (!estado.abierta) return;
  try { await api(ruta, { id: estado.abierta, ...cuerpo }); await refrescarChat(true); refrescarLista(); }
  catch (e) { $('error').textContent = e.message; $('error').hidden = false; }
}
$('sel-etapa').addEventListener('change', (e) => accion('/panel/api/etapa', { etapa: e.target.value }));
$('sel-seg').addEventListener('change', (e) => { if (e.target.value !== '') accion('/panel/api/seguimiento', { dias: Number(e.target.value) }); });
$('btn-pasar').addEventListener('click', () => { if (confirm('El asistente dejará de responder y la conversación quedará con el equipo. ¿Continuar?')) accion('/panel/api/pasar', {}); });

$('btn-borrar').addEventListener('click', async () => {
  if (!estado.abierta) return;
  if (!confirm('¿Borrar esta conversación definitivamente? No se puede deshacer.')) return;
  try { await api('/panel/api/borrar', { id: estado.abierta }); } catch (e) { alert(e.message); return; }
  estado.abierta = null; $('detalle').hidden = true; $('vista').classList.remove('con-chat'); refrescarLista();
});

$('volver').addEventListener('click', () => { estado.abierta = null; $('vista').classList.remove('con-chat'); $('detalle').hidden = true; refrescarLista(); });

$('btn-avisos').addEventListener('click', async () => {
  pitar();
  if ('Notification' in window) { try { await Notification.requestPermission(); } catch { /* ignorar */ } }
  $('btn-avisos').textContent = 'Avisos activados';
});

refrescarLista();
setInterval(refrescarLista, 15000);


// ---- Etapa 2: emoticonos, archivos y respuestas rápidas ----
const EMOJIS = ['😊','🙂','😉','👍','👌','🙏','👋','✅','❤️','🌟','📎','📅','⏰','📞','💬','📍','🧡','😀','🤝','🙌'];
const emojis = $('emojis');
for (const e of EMOJIS) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.setAttribute('aria-label', `Insertar ${e}`);
  b.addEventListener('click', () => { insertar(e); $('texto').focus(); });
  emojis.append(b);
}
$('btn-emoji').addEventListener('click', () => { emojis.hidden = !emojis.hidden; });

function insertar(texto) {
  const t = $('texto'); const ini = t.selectionStart ?? t.value.length; const fin = t.selectionEnd ?? t.value.length;
  t.value = t.value.slice(0, ini) + texto + t.value.slice(fin);
  t.selectionStart = t.selectionEnd = ini + texto.length;
}

const MAX_ARCHIVO = 5 * 1024 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'application/pdf'];
$('btn-archivo').addEventListener('click', () => $('archivo').click());
$('archivo').addEventListener('change', async () => {
  const f = $('archivo').files[0]; $('archivo').value = '';
  const aviso = $('estado-envio'); const error = $('error');
  if (!f || !estado.abierta) return;
  error.hidden = true;
  if (!TIPOS.includes(f.type)) { error.textContent = 'Solo se pueden enviar imágenes JPG o PNG y archivos PDF.'; error.hidden = false; return; }
  if (f.size > MAX_ARCHIVO) { error.textContent = 'El archivo pesa más de 5 MB.'; error.hidden = false; return; }
  if (!confirm(`¿Enviar "${f.name}" al cliente?`)) return;
  aviso.textContent = 'Enviando archivo…'; aviso.hidden = false; $('btn-enviar').disabled = true;
  try {
    const datos = await new Promise((ok, mal) => {
      const r = new FileReader(); r.onerror = () => mal(new Error('No se pudo leer el archivo'));
      r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(f);
    });
    await api('/panel/api/archivo', { id: estado.abierta, nombre: f.name, tipo: f.type, datos, leyenda: $('texto').value.trim() });
    $('texto').value = ''; await refrescarChat(true); refrescarLista();
  } catch (e) { error.textContent = e.message; error.hidden = false; }
  aviso.hidden = true; $('btn-enviar').disabled = false;
});

let rapidas = [];
function pintarRapidas() {
  const caja = $('rapidas'); caja.replaceChildren();
  for (const r of rapidas) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'secundario'; b.textContent = r.titulo;
    b.title = r.texto;
    b.addEventListener('click', () => { insertar(r.texto); $('texto').focus(); });
    caja.append(b);
  }
}
async function cargarRapidas() { try { rapidas = (await api('/panel/api/respuestas')).respuestas; pintarRapidas(); } catch { /* sin respuestas */ } }

function filaRapida(r = { titulo: '', texto: '' }) {
  const f = document.createElement('div'); f.className = 'fila-rapida';
  const t = document.createElement('input'); t.value = r.titulo; t.maxLength = 40; t.placeholder = 'Título'; t.setAttribute('aria-label', 'Título');
  const x = document.createElement('textarea'); x.value = r.texto; x.maxLength = 1000; x.rows = 2; x.placeholder = 'Texto'; x.setAttribute('aria-label', 'Texto');
  const d = document.createElement('button'); d.type = 'button'; d.className = 'peligro'; d.textContent = '✕'; d.setAttribute('aria-label', 'Quitar');
  d.addEventListener('click', () => f.remove());
  f.append(t, x, d); return f;
}
$('btn-editar-rapidas').addEventListener('click', () => {
  const l = $('lista-rapidas'); l.replaceChildren(...rapidas.map(filaRapida)); $('dlg-rapidas').showModal();
});
$('btn-agregar-rapida').addEventListener('click', () => $('lista-rapidas').append(filaRapida()));
$('btn-cancelar-rapidas').addEventListener('click', () => $('dlg-rapidas').close());
$('form-rapidas').addEventListener('submit', async () => {
  const lista = [...$('lista-rapidas').children].map((f) => ({ titulo: f.children[0].value, texto: f.children[1].value }));
  try { rapidas = (await api('/panel/api/respuestas', { respuestas: lista })).respuestas; pintarRapidas(); } catch (e) { alert(e.message); }
});
cargarRapidas();
