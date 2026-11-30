// Textos fijos del agente. El aviso de privacidad es un BORRADOR: requiere revisión de abogado
// y aprobación expresa de Nicole antes de usar el número real (ver docs/agente-whatsapp.md).
export const TEXTOS = {
  aviso:
    'Hola, soy el asistente de Ortopedia Humberto Salazar, empresa familiar con más de 40 años fabricando productos ortopédicos a medida.\n\n' +
    'Antes de seguir, un aviso de privacidad: para preparar tu cotización te pediré solo lo mínimo (producto de interés, para quién es, comuna y si cuentas con indicación médica). ' +
    'Un asistente de inteligencia artificial procesa tus mensajes y luego una persona del equipo continúa la conversación. ' +
    'Usamos estos datos solo para cotizar; no los usamos para publicidad. Guardamos tu conversación hasta 30 días después de tu último mensaje y luego se borra sola; puedes escribir BORRAR en cualquier momento para eliminarla antes.\n\n' +
    'Este chat no reemplaza la evaluación de un profesional de la salud.\n\n' +
    '¿Aceptas que usemos tus datos así? Responde SÍ para continuar o NO. También puedes escribir PERSONA para hablar con alguien del equipo.',
  recordatorioConsentimiento:
    'Para poder ayudarte necesito que respondas SÍ si aceptas el aviso de privacidad, o NO si prefieres no continuar. También puedes escribir PERSONA para hablar con alguien del equipo.',
  consentimientoOk: 'Gracias. ¿Qué producto te interesa cotizar? (por ejemplo corsé ortopédico, plantillas, férulas para juanetes o calzado ortopédico)',
  rechazo:
    'Entendido, no continuaremos y no guardamos tus datos. Si más adelante quieres cotizar, escríbenos de nuevo o pide hablar con una persona del equipo.',
  derivado:
    'Listo, ya pasé tu consulta a una persona del equipo. Te escribirá por este mismo chat. Gracias por tu paciencia.',
  yaDerivado: 'Tu conversación ya está con una persona del equipo; te responderá por aquí. Gracias por tu paciencia.',
  borrado: 'Listo, eliminé tu conversación de nuestro sistema. Si quieres volver a cotizar, escríbenos de nuevo.',
  noTexto:
    'Por ahora por este medio solo puedo leer mensajes de texto. Una persona del equipo revisará lo que enviaste y te contactará.',
  limite: 'Has enviado muchos mensajes seguidos. Una persona del equipo te contactará pronto.',
  falla: 'Tuvimos un problema técnico. Una persona del equipo te contactará por este chat. Disculpa las molestias.',
};
