// Cliente mínimo de la WhatsApp Cloud API. Las pruebas reales contra Meta deben hacerse
// desde un servidor con salida a graph.facebook.com (el entorno de desarrollo en la nube lo bloquea).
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
    if (!r.ok) {
      // No se registra el cuerpo del mensaje (puede contener datos del cliente). Solo el código HTTP
      // y los códigos de error que devuelve Meta (tipo, código, subcódigo, traza), que no incluyen datos del cliente.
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
      throw new Error(`WhatsApp respondió ${r.status}${detalle}`);
    }
    return r.json();
  }

  return {
    enviarTexto: (a, texto) =>
      llamar({ to: a, type: 'text', text: { body: texto.slice(0, 4000), preview_url: false } }),
    marcarLeido: (idMensaje) =>
      llamar({ status: 'read', message_id: idMensaje }).catch(() => {}),
  };
}
