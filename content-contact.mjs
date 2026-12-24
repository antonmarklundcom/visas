// Last content layer: the form is the only contact path. No phone or messaging number is published
// (Anton, 23 Dec 2026). verify.mjs fails the build if one comes back.
const ASK = { es: 'Hacer una consulta', en: 'Ask a question' };
const EXACT = new Map(Object.entries({
  'Consultar por WhatsApp': ASK.es, 'Evaluar mi caso por WhatsApp': ASK.es, 'Seguir por WhatsApp': 'Ir al formulario',
  'Ask on WhatsApp': ASK.en, 'Discuss my case on WhatsApp': ASK.en, 'Continue on WhatsApp': 'Go to the form',
  'Consulta por WhatsApp': 'Formulario de consulta', 'Contacto por WhatsApp': 'Formulario de consulta',
  'Escribí por WhatsApp con tu destino y una consulta general. No envíes pasaportes, contraseñas ni datos de pago.':
    'Usá el formulario de contacto con tu destino y una consulta general. No envíes pasaportes, contraseñas ni datos de pago.',
  'Use WhatsApp for a general question. Do not send passports, passwords or payment details.':
    'Use the contact form for a general question. Do not send passports, passwords or payment details.',
  '¿Puedo mandar mi pasaporte o mis contraseñas por WhatsApp para una consulta?': '¿Puedo mandar mi pasaporte o mis contraseñas para una consulta?',
}));
const PHRASES = [
  ['podés consultar por WhatsApp', 'podés dejar tu consulta en el formulario'],
  ['consultá por WhatsApp', 'dejá tu consulta en el formulario'],
  ['Enlaces oficiales y consultas por WhatsApp.', 'Enlaces oficiales y formulario de consulta.'],
  ['escribinos por WhatsApp para orientarte sobre tu consulta de visa', 'dejá tu consulta de visa en el formulario'],
  ['ni datos de pago por WhatsApp o por el formulario', 'ni datos de pago por el formulario'],
  ['Nuestro WhatsApp no es un canal consular.', 'Nuestro formulario no es un canal consular.'],
  ['Ask a general question on WhatsApp to find the next step.', 'Use the contact form to ask a general question.'],
];
const rewrite = value => {
  if (typeof value === 'string') return EXACT.get(value) || PHRASES.reduce((text, [from, to]) => text.replaceAll(from, to), value);
  if (Array.isArray(value)) return value.map(rewrite);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewrite(v)]));
  return value;
};

const privacy = en => en ? [
  { title: 'Information collected', body: 'Your phone number and, if you add them, your name, email, topic and message. We also receive the page you came from on this website and, when available, the campaign that brought you here. To stop abusive submissions, the form temporarily keeps a code derived from your internet address.' },
  { title: 'What we use it for', body: 'We use this information only to handle your enquiry. The website sends it to Responde, the system where we receive and answer enquiries.' },
  { title: 'How long it is kept', body: 'The website keeps a private copy, not publicly accessible, for 30 days, so that no enquiry is lost if delivery is interrupted. Enquiries in Responde are kept separately, for follow-up.' },
  { title: 'Share only what is needed', body: 'A destination and a general question are enough. Do not send passports, identity documents, passwords, medical records or payment information.' },
  { title: 'Questions about your information', body: 'Use the contact form to ask for access, correction or deletion. Include the reference of your enquiry and do not attach identity documents.', links: [{ label: 'Contact about privacy', href: '/en/contact/' }] },
  { title: 'Optional measurement', body: 'Optional analytics are currently disabled. If they are enabled later, the website asks for your choice first. They never include the content of your form.' },
] : [
  { title: 'Información que recibimos', body: 'Tu teléfono y, si los agregás, tu nombre, correo, tema y mensaje. También recibimos la página de este sitio desde la que llegaste al formulario y, cuando existe, la campaña que te trajo. Para frenar envíos abusivos, el formulario guarda de forma temporal un código derivado de tu dirección de internet.' },
  { title: 'Para qué la usamos', body: 'Usamos estos datos únicamente para atender tu consulta. El sitio los envía a Responde, el sistema donde recibimos y contestamos las consultas.' },
  { title: 'Cuánto tiempo se conserva', body: 'El sitio guarda una copia privada, sin acceso público, durante 30 días, para que ninguna consulta se pierda si el envío se interrumpe. En Responde la consulta se conserva por separado, para el seguimiento.' },
  { title: 'Compartí solo lo necesario', body: 'Alcanza con tu destino y una duda general. No envíes pasaportes, documentos de identidad, contraseñas, antecedentes médicos ni datos de pago.' },
  { title: 'Consultas sobre tus datos', body: 'Usá el formulario de contacto para pedir acceso, corrección o eliminación. Indicá la referencia de tu consulta y no envíes documentos de identidad.', links: [{ label: 'Consultar sobre mis datos', href: '/contacto/' }] },
  { title: 'Medición opcional', body: 'La analítica opcional está deshabilitada. Si se habilita más adelante, el sitio pide tu elección antes de cargarla. Nunca incluye el contenido de tu formulario.' },
];

export function applyContact(pages, footer) {
  for (let i = 0; i < pages.length; i++) pages[i] = rewrite(pages[i]);
  footer.splice(0, footer.length, ...rewrite(footer));
  const get = path => pages.find(p => p.path === path);
  Object.assign(get('/contacto/'), { description: 'Contanos a dónde querés viajar y qué duda tenés sobre tu visa. Dejá tu consulta en el formulario, desde cualquier ciudad de Paraguay.' });
  get('/contacto/').hero.lead = 'Contanos tu destino y tu duda en el formulario. No hace falta enviar documentos.';
  Object.assign(get('/en/contact/'), { description: 'Tell us your destination and your visa question. Send your enquiry in English with our contact form.' });
  get('/en/contact/').hero.lead = 'Tell us your destination and your question in the form. You do not need to send documents.';
  Object.assign(get('/gracias.html'), { description: 'Dejá tu consulta de visa en el formulario de contacto o volvé al inicio.' });
  Object.assign(get('/gracias.html').hero, { title: 'Tu consulta de visa.', lead: 'Si todavía no enviaste tu consulta, usá el formulario. Al completar el envío, la confirmación aparece en la misma página.' });
  Object.assign(get('/en/thank-you.html'), { description: 'Send your visa enquiry with the contact form or return to our English home page.' });
  Object.assign(get('/en/thank-you.html').hero, { title: 'Your visa enquiry.', lead: 'If you have not sent your enquiry yet, use the form. Once it is sent, the confirmation appears on the same page.' });
  for (const page of pages) for (const s of page.sections) if (s.type === 'contact') { delete s.alternative; delete s.alternativeBody; }
  get('/privacidad/').sections = [{ type: 'prose', items: privacy(false) }];
  get('/en/privacy/').sections = [{ type: 'prose', items: privacy(true) }];
}
