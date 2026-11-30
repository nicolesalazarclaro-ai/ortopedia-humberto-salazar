// Panel del equipo. Todo el texto de clientes se inserta con textContent (nunca como HTML).
const $ = (id) => document.getElementById(id);
const estado = { abierta: null, sinLeerPrevio: 0, primera: true, ultimoCuerpo: '' };
let audio = null;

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
    b.className = 'item' + (c.noLeido ? ' alerta' : '') + (c.id === estado.abierta ? ' activa' : '');
    const l1 = document.createElement('div'); l1.className = 'linea1';
    const nombre = document.createElement('span'); nombre.textContent = c.numeroParcial || 'Cliente';
    const et = document.createElement('span'); et.className = 'etiqueta' + (c.estado === 'derivado' ? ' derivado' : '');
    et.textContent = c.noLeido ? 'Atender' : (c.estado === 'derivado' ? 'Con el equipo' : 'Con el asistente');
    l1.append(nombre, et);
    const l2 = document.createElement('div'); l2.className = 'linea2';
    l2.textContent = c.ultimo ? c.ultimo.texto : (MOTIVOS[c.motivo] || c.resumen || '');
    b.append(l1, l2);
    b.addEventListener('click', () => abrir(c.id));
    li.append(b); items.append(li);
  }
  const n = datos.sinLeer;
  $('contador').hidden = n === 0; $('contador').textContent = n;
  document.title = (n ? `(${n}) ` : '') + 'Panel de conversaciones';
  if (!estado.primera && n > estado.sinLeerPrevio) avisar(n);
  estado.sinLeerPrevio = n; estado.primera = false;
}

async function refrescarLista() {
  try { pintarLista(await api('/panel/api/conversaciones')); } catch (e) { /* se reintenta */ }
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
    const huella = JSON.stringify([c.mensajes.length, c.noLeido, c.ventanaAbierta, c.estado]);
    if (!forzar && huella === estado.ultimoCuerpo) return;
    estado.ultimoCuerpo = huella;
    $('chat-numero').textContent = c.numero || 'Cliente';
    const et = $('chat-estado');
    et.textContent = c.estado === 'derivado' ? 'Con el equipo' : 'Con el asistente';
    et.className = 'etiqueta' + (c.estado === 'derivado' ? ' derivado' : '');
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
