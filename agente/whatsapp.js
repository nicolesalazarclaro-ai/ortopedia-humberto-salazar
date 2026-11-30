// Cliente mínimo de la WhatsApp Cloud API. Las pruebas reales contra Meta deben hacerse
// desde un servidor con salida a graph.facebook.com (el entorno de desarrollo en la nube lo bloquea).

// Convierte una respuesta de error de Meta en un Error. No registra el cuerpo del mensaje (puede
// contener datos del cliente): solo el código HTTP y los códigos de error de Meta (tipo, código,
// subcódigo, traza), que no incluyen datos del cliente.
async function errorDe(r) {
  let detalle = '';
  try {
    const texto = await r.text();
    try {
      const e = JSON.parse(texto).error || {};
      detalle = ` (tipo ${e.type}, código ${e.code}, subcódigo ${e.error_subcode ?? '-'}, traza ${e.fbtrace_id ?? '-'}, detalle: ${String(e.message || '').slice(0, 160)})`;
    } catch {
      detalle = ` (respuesta no JSON: ${texto.slice(0, 120).replace(/\s+/g, ' ')})`;
    }
  } catch { /* sin cuerpo legible */ }
  return new Error(`WhatsApp respondió ${r.status}${detalle}`);
}

export const TIPOS_ARCHIVO = { 'image/jpeg': 'image', 'image/png': 'image', 'application/pdf': 'document' };
export const MAX_BYTES_ARCHIVO = 5 * 1024 * 1024;

export function crearWhatsApp(cfg, fetchFn = fetch) {
  const url = `${cfg.graphBase}/${cfg.graphVersion}/${cfg.phoneNumberId}/messages`;

  async function llamar(cuerpo) {
    if (cfg.simulacion) {
      console.log('[simulación] WhatsApp ←', JSON.stringify(cuerpo));
      return { ok: true };
    }
    const r = await fetchFn(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.tokenWhatsApp}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', ...cuerpo }),
    });
    if (!r.ok) throw await errorDe(r);
    return r.json();
  }

  // Sube el archivo a WhatsApp (no queda guardado en nuestro servidor) y lo envía al cliente.
  async function enviarArchivo(a, { datos, nombre, tipo, leyenda = '' }) {
    const clase = TIPOS_ARCHIVO[tipo];
    if (!clase) throw new Error('Tipo de archivo no permitido');
    if (!datos?.length || datos.length > MAX_BYTES_ARCHIVO) throw new Error('Archivo vacío o demasiado grande');
    if (cfg.simulacion) {
      console.log(`[simulación] WhatsApp ← archivo ${tipo} (${datos.length} bytes)`);
      return { ok: true };
    }
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', tipo);
    form.append('file', new Blob([datos], { type: tipo }), nombre);
    const subida = await fetchFn(url.replace(/\/messages$/, '/media'), {
      method: 'POST', headers: { Authorization: `Bearer ${cfg.tokenWhatsApp}` }, body: form,
    });
    if (!subida.ok) throw await errorDe(subida);
    const { id } = await subida.json();
    const objeto = clase === 'image'
      ? { id, ...(leyenda ? { caption: leyenda.slice(0, 1000) } : {}) }
      : { id, filename: nombre, ...(leyenda ? { caption: leyenda.slice(0, 1000) } : {}) };
    return llamar({ to: a, type: clase, [clase]: objeto });
  }

  return {
    enviarArchivo,
    enviarTexto: (a, texto) =>
      llamar({ to: a, type: 'text', text: { body: texto.slice(0, 4000), preview_url: false } }),
    marcarLeido: (idMensaje) =>
      llamar({ status: 'read', message_id: idMensaje }).catch(() => {}),
  };
}
