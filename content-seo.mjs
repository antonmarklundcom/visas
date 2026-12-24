// Search round, 23 December 2026. Runs last, on top of the editorial passes.
// Wording follows Paraguay search volumes (docs/kwp). Every added fact has an official source:
// - Ley 6984/2022 de Migraciones, arts. 45, 46, 47, 50, 52, 54, 57, 59.
// - Policía Nacional, Departamento de Identificaciones: passport requirements page.
// - Poder Judicial: travel permits for minors.
// - UK Immigration Rules, Appendix ETA National List (Paraguay is listed).
const DATE = '2026-12-23';
const LEY = { label: 'Ley N.º 6984/2022 de Migraciones (Biblioteca del Congreso)', href: 'https://www.bacn.gov.py/leyes-paraguayas/10973/ley-n-6984-de-migraciones' };
const MIGRACIONES = { label: 'Dirección Nacional de Migraciones', href: 'https://migraciones.gov.py/' };
const PASAPORTE = { label: 'Identificaciones: requisitos del pasaporte', href: 'https://www.identificaciones.gov.py/egov/pasaporte' };
const MENORES = { label: 'Poder Judicial: autorización para viajar al exterior de niños, niñas y adolescentes', href: 'https://www.pj.gov.py/contenido/460-requisito-permiso-del-menor' };
const G = '/guias/';

export function applySeo(PAGES) {
  const get = path => { const p = PAGES.find(x => x.path === path); if (!p) throw new Error('content-seo: missing ' + path); return p; };
  const article = path => get(path).sections.find(s => s.type === 'article');
  const faq = (path, pairs) => { const f = get(path).sections.find(s => s.type === 'faq'); f.items.unshift(...pairs.map(([question, answer]) => ({ question, answer }))); };
  const before = (path, type, ...sections) => { const p = get(path), i = p.sections.findIndex(s => s.type === type); if (i < 0) throw new Error('content-seo: no ' + type + ' in ' + path); p.sections.splice(i, 0, ...sections); };

  // [title, description, H1]; null keeps the current text.
  const heads = {
    '/': ['Visa americana en Paraguay: requisitos, DS-160 y cita', 'Cómo solicitar la visa americana desde Paraguay: requisitos, formulario DS-160, arancel, cita y entrevista en Asunción, con enlaces oficiales.', 'Visa americana desde Paraguay, sin improvisar.'],
    '/visa-americana/': ['Visa para Estados Unidos desde Paraguay: qué tipo pedir', 'Turismo, estudios, trabajo o renovación: encontrá qué visa para Estados Unidos corresponde a tu viaje desde Paraguay y qué preparar en cada caso.', 'Visa para Estados Unidos desde Paraguay: encontrá la tuya'],
    '/visa-americana/turista/': ['Visa de turista B1/B2 para Estados Unidos desde Paraguay', null, 'Visa de turista B1/B2 para Estados Unidos: requisitos y pasos'],
    '/visa-americana/renovacion/': ['Renovación de visa americana en Paraguay: qué revisar', null, 'Renovación de la visa americana en Paraguay'],
    '/visa-americana/entrevista/': ['Entrevista para la visa americana en Asunción: preparate', 'Cómo prepararte para la entrevista de visa en la Embajada de Estados Unidos en Asunción: explicá tu viaje con tus palabras, sin memorizar un guion.', 'Entrevista para la visa americana: cómo prepararte'],
    '/guias/requisitos-visa-americana-paraguay/': ['Requisitos para la visa americana en Paraguay', 'Requisitos para la visa americana desde Paraguay: pasaporte, DS-160, foto, comprobante del arancel y cómo explicar tu viaje y su financiación.', 'Requisitos para la visa americana en Paraguay'],
    '/guias/como-llenar-el-ds-160/': [null, null, 'Formulario DS-160: cómo llenarlo desde Paraguay, paso a paso'],
    '/guias/embajada-de-estados-unidos-en-paraguay/': ['Embajada de Estados Unidos en Paraguay: citas y visas', 'Cómo sacar cita de visa en la Embajada de Estados Unidos en Paraguay: pasos, sistema oficial y qué revisar si viajás a Asunción desde el interior.', 'Embajada de Estados Unidos en Paraguay: cómo es el trámite de visa'],
    '/guias/cuanto-cuesta-la-visa-americana/': [null, null, 'Cuánto cuesta la visa americana en Paraguay'],
    '/guias/migraciones-paraguay/': ['Migraciones Paraguay: residencia, requisitos y carnet', 'Qué trámites de residencia se hacen en Migraciones Paraguay: temporal, permanente y precaria, qué documentos nombra la ley y dónde confirmarlos.', 'Migraciones Paraguay: qué trámite de residencia te corresponde'],
    '/residencia-en-paraguay/': ['Residencia en Paraguay: temporal, permanente y requisitos', 'Residencia en Paraguay para extranjeros: diferencias entre precaria, temporal y permanente, documentos que pide la ley y enlaces a Migraciones.', 'Residencia en Paraguay para extranjeros: por dónde empezar'],
    '/residencia-en-paraguay/permanente/': ['Residencia permanente en Paraguay: requisitos y carnet', 'Residencia permanente (radicación) en Paraguay: cuándo se pide, documentos que enumera la Ley 6984/2022, carnet y ausencias del país.', 'Residencia permanente en Paraguay: requisitos y carnet'],
    '/residencia-en-paraguay/temporal/': ['Residencia temporal en Paraguay: requisitos y duración', 'Residencia temporal en Paraguay: cuánto dura, documentos que enumera la Ley 6984/2022 y qué es la residencia precaria mientras dura el trámite.', 'Residencia temporal en Paraguay: requisitos y duración'],
    '/residencia-en-paraguay/requisitos/': ['Requisitos para la residencia en Paraguay: documentos', 'Requisitos para residencia en Paraguay: documentos para la temporal y la permanente, apostilla, traducción y qué confirmar con Migraciones.', 'Requisitos para la residencia en Paraguay: qué documentos preparar'],
    '/work-and-travel/': ['Work and Travel desde Paraguay: visa J-1 y patrocinador', null, 'Work and Travel desde Paraguay: visa J-1 y patrocinador'],
    '/visa-canada/': ['Visa para Canadá desde Paraguay: visita o estudios', null, 'Visa para Canadá desde Paraguay'],
    '/visa-espana/': ['Visa para España desde Paraguay: estudios y trabajo', null, 'Visa para España desde Paraguay: estudios, trabajo y larga estadía'],
    '/visa-australia/': ['Visa para Australia desde Paraguay: opciones oficiales', null, 'Visa para Australia desde Paraguay'],
    '/guias/renovar-pasaporte-paraguayo/': ['Pasaporte paraguayo: requisitos y renovación', 'Requisitos para sacar o renovar el pasaporte paraguayo según Identificaciones: cédula, constancia tributaria, menores y pasaporte extraviado.', 'Pasaporte paraguayo: requisitos para sacarlo o renovarlo'],
    '/guias/viajar-al-reino-unido-desde-paraguay/': ['Viajar al Reino Unido desde Paraguay: visa y ETA', 'Turismo en el Reino Unido con pasaporte paraguayo: por qué necesitás una ETA aunque no lleves visa, y qué tener listo para el control de frontera.', null],
    '/guias/destinos-sin-visa-para-paraguayos/': ['Destinos sin visa para paraguayos: guía por país', null, null],
    '/guias/': [null, null, 'Guías de visa y viaje desde Paraguay'],
    '/preguntas-frecuentes/': [null, null, 'Preguntas frecuentes sobre visas desde Paraguay'],
  };
  for (const [path, [title, description, h1]] of Object.entries(heads)) {
    const p = get(path);
    if (title) p.title = title;
    if (description) p.description = description;
    if (h1) p.hero.title = h1;
  }

  const leads = {
    '/residencia-en-paraguay/temporal/': 'Cuánto dura, qué documentos enumera la ley y qué es la residencia precaria. La lista vigente se confirma en Migraciones.',
    '/residencia-en-paraguay/permanente/': 'Cuándo se pide, qué documentos enumera la ley y qué cuidar para no perderla. La lista vigente se confirma en Migraciones.',
    '/residencia-en-paraguay/requisitos/': 'Los documentos que enumera la ley para la residencia temporal y la permanente, y cómo preparar los que vienen de otro país.',
    '/guias/migraciones-paraguay/': 'Precaria, temporal o permanente: ubicá tu trámite y qué confirmar en Migraciones. Este sitio es privado y no gestiona residencias.',
    '/guias/renovar-pasaporte-paraguayo/': 'Qué pide Identificaciones a mayores y menores, qué hacer si perdiste el pasaporte y por qué conviene revisar el vencimiento antes de pedir una visa o comprar pasajes.',
  };
  for (const [path, lead] of Object.entries(leads)) get(path).hero.lead = lead;

  // Related pages: link to the next useful step instead of the same three pages everywhere.
  const g = slug => G + slug + '/';
  const DS = g('como-llenar-el-ds-160'), EMB = g('embajada-de-estados-unidos-en-paraguay'), PAGO = g('pagar-tasa-y-agendar-visa-eeuu'), PREG = g('preguntas-entrevista-visa-americana'), VINC = g('demostrar-vinculos-con-paraguay-visa-americana'), REQ = g('requisitos-visa-americana-paraguay'), FOTO = g('foto-para-visa-americana-requisitos'), PASS = g('renovar-pasaporte-paraguayo'), MIG = g('migraciones-paraguay'), CHECK = g('checklist-visa-americana');
  const R = '/residencia-en-paraguay/';
  const related = {
    '/visa-americana/': [REQ, EMB, PAGO],
    '/visa-americana/turista/': [REQ, g('que-se-puede-hacer-con-visa-b2'), g('cuanto-cuesta-la-visa-americana')],
    '/visa-americana/renovacion/': [g('renovar-visa-americana-sin-entrevista'), g('visa-americana-pasaporte-nuevo-o-vencido'), DS],
    '/visa-americana/estudiante/': [DS, PREG, '/work-and-travel/'],
    '/visa-americana/trabajo/': [g('que-se-puede-hacer-con-visa-b2'), PREG, g('estafas-visa-americana-paraguay')],
    '/visa-americana/entrevista/': [PREG, VINC, EMB],
    '/visa-americana/denegada/': [g('visa-americana-denegada-214b'), g('procesamiento-administrativo-221g-visa-americana'), VINC],
    '/visa-canada/': [g('visa-canada-paraguayos'), g('destinos-sin-visa-para-paraguayos'), PASS],
    '/visa-australia/': ['/work-and-travel/', g('destinos-sin-visa-para-paraguayos'), PASS],
    '/visa-espana/': [g('requisitos-para-viajar-a-espana-desde-paraguay'), g('etias-europa-paraguayos'), g('seguro-de-viaje-desde-paraguay')],
    '/work-and-travel/': ['/visa-americana/estudiante/', DS, PREG],
    [REQ]: [CHECK, FOTO, DS],
    [DS]: [FOTO, PAGO, g('glosario-visa-americana')],
    [PREG]: [VINC, EMB, g('visa-americana-tratamiento-medico')],
    [g('visa-americana-denegada-214b')]: [VINC, g('procesamiento-administrativo-221g-visa-americana'), '/visa-americana/denegada/'],
    [EMB]: [PAGO, g('cuanto-tarda-la-visa-americana-paraguay'), DS],
    [g('cuanto-cuesta-la-visa-americana')]: [PAGO, g('visa-integrity-fee-usa-paraguay'), g('estafas-visa-americana-paraguay')],
    [CHECK]: [FOTO, PAGO, EMB],
    [VINC]: [PREG, g('carta-de-invitacion-visa-americana'), g('visa-americana-denegada-214b')],
    [g('viajar-brasil-argentina-desde-paraguay')]: [g('viajar-a-chile-y-uruguay-desde-paraguay'), g('seguro-de-viaje-desde-paraguay'), PASS],
    [g('destinos-sin-visa-para-paraguayos')]: [g('viajar-al-reino-unido-desde-paraguay'), g('viajar-a-mexico-desde-paraguay'), g('etias-europa-paraguayos')],
    [MIG]: [R + 'temporal/', R + 'permanente/', R + 'requisitos/'],
    [R + 'temporal/']: [R + 'requisitos/', R + 'permanente/', MIG],
    [R + 'permanente/']: [R + 'temporal/', R + 'requisitos/', MIG],
    [R + 'requisitos/']: [R + 'temporal/', R + 'permanente/', MIG],
  };
  for (const [path, list] of Object.entries(related)) { list.forEach(get); get(path).related = list; }
  get('/').sections.find(s => s.type === 'destinationCards').more.push(
    { label: 'Embajada de EE. UU. en Paraguay', href: EMB }, { label: 'Migraciones Paraguay', href: MIG }, { label: 'Pasaporte paraguayo', href: PASS }, { label: 'Preguntas frecuentes', href: '/preguntas-frecuentes/' });

  // Residency: replace "ask Migraciones" with what the law itself lists.
  const temporalDocs = ['Pasaporte o documento de identidad vigente.', 'Visa consular verificada por el Ministerio de Relaciones Exteriores, solo en los casos en que se requiera.', 'Constancia de ingreso al país.', 'Certificado de nacimiento y certificado de estado civil.', 'Antecedentes penales o policiales vigentes del país de origen o de residencia en los últimos 3 años, desde los 14 años de edad.', 'Certificado de Interpol y certificado de antecedentes para extranjeros de la Policía Nacional, desde los 14 años de edad.', 'Dos declaraciones juradas ante Migraciones: una de respeto a la Constitución y las leyes, y otra de tu actividad y tu domicilio en Paraguay.', 'Pago del arancel que corresponda.'];
  const permanenteDocs = ['Pasaporte o documento de identidad vigente.', 'Carnet de residencia temporal y cédula de identidad paraguaya.', 'Documentos que acrediten cambios de estado civil, ocupación, nombre o apellido, si los hubo.', 'Antecedentes del Departamento de Identificaciones, antecedentes para extranjeros, antecedentes judiciales y certificado de Interpol, desde los 14 años de edad.', 'Si sos inversionista, documentos que acrediten la inversión o la empresa.', 'Pago del arancel que corresponda.'];
  const note = 'Es el listado de la Ley 6984/2022. La reglamentación puede sumar requisitos y Migraciones puede eximir algunos, así que confirmá la lista vigente antes de pagar gestiones.';
  before(R + 'temporal/', 'faq',
    { type: 'bullets', id: 'requisitos', title: 'Documentos para la residencia temporal', body: note, items: temporalDocs },
    { type: 'bullets', id: 'duracion', title: 'Cuánto dura y qué viene después', tone: 'paper-2', items: ['La ley prevé un plazo de hasta 2 años, prorrogable por igual período.', 'En general es el paso previo a la residencia permanente. La ley exceptúa a ciertos inversionistas y a familiares extranjeros de paraguayos repatriados.', 'Con la residencia otorgada, la Policía Nacional expide la cédula de identidad paraguaya para extranjeros.'] });
  faq(R + 'temporal/', [['¿Qué es la residencia precaria en Paraguay?', 'Es la situación de quien ya pidió la residencia temporal y espera la resolución. La ley prevé un carnet de residencia precaria válido por 90 días corridos, que permite permanecer, salir y volver a entrar, trabajar y estudiar. Tenerlo no asegura que la residencia temporal se apruebe.']]);
  before(R + 'permanente/', 'faq',
    { type: 'bullets', id: 'requisitos', title: 'Documentos para la residencia permanente', body: note, items: permanenteDocs },
    { type: 'bullets', id: 'carnet', title: 'Cuándo se pide y qué cuidar después', tone: 'paper-2', items: ['La residencia permanente se pide, en general, después de cumplir el plazo de la residencia temporal.', 'Permite residir de forma indefinida, pero el carnet se renueva cada 10 años.', 'Se puede perder por una ausencia de más de 3 años del país sin justificarla ante Migraciones.'] });
  faq(R + 'permanente/', [['¿Radicación y residencia permanente son lo mismo?', 'En Paraguay mucha gente llama radicación al trámite de residencia. La Ley 6984/2022 usa los nombres residencia temporal y residencia permanente; al consultar en Migraciones, conviene usar esos términos para que te indiquen la lista correcta.']]);
  before(R + 'requisitos/', 'faq',
    { type: 'bullets', id: 'temporal', title: 'Para la residencia temporal', body: note, items: temporalDocs },
    { type: 'bullets', id: 'permanente', title: 'Para la residencia permanente', tone: 'paper-2', items: permanenteDocs },
    { type: 'bullets', id: 'apostilla', title: 'Documentos que vienen de otro país', items: ['Tienen que estar vigentes y legalizados o apostillados.', 'Si están en otro idioma, se traducen al español con un traductor público matriculado en Paraguay.', 'La ley también acepta un traductor público habilitado en el exterior; en ese caso, la traducción se apostilla o legaliza.'] });
  faq(R, [['¿Qué tipos de residencia hay en Paraguay?', 'La Ley 6984/2022 distingue tres: la espontánea u ocasional, de hasta 90 días prorrogables; la temporal, de hasta 2 años prorrogables; y la permanente, que en general se pide después de la temporal. Mientras se tramita la temporal, la persona tiene residencia precaria.']]);
  article(MIG).items.splice(1, 0,
    { id: 'tipos', title: 'Precaria, temporal o permanente', paragraphs: ['La Ley 6984/2022 prevé la residencia espontánea u ocasional (hasta 90 días, prorrogables), la temporal (hasta 2 años, prorrogables) y la permanente, que en general se pide después de cumplir la temporal. Quien tramita la temporal tiene, mientras tanto, residencia precaria.', 'La precaria se acredita con un carnet válido por 90 días corridos que permite permanecer, salir y volver a entrar, trabajar y estudiar. No asegura una resolución favorable.'], links: [{ label: 'Residencia temporal: requisitos y duración', href: R + 'temporal/' }, { label: 'Residencia permanente: requisitos y carnet', href: R + 'permanente/' }] },
    { id: 'oficinas', title: 'Antes de ir a una oficina', paragraphs: ['Si estás en Ciudad del Este, Encarnación u otra ciudad, consultá en el sitio de Migraciones qué oficina atiende tu trámite, en qué horario y si hace falta turno. No publicamos teléfonos ni direcciones porque cambian y no pudimos verificarlos en la fuente oficial.'], links: [MIGRACIONES] });
  for (const path of [R, R + 'temporal/', R + 'permanente/', R + 'requisitos/', MIG]) { const p = get(path); p.sources = [...p.sources.filter(s => s.href !== MIGRACIONES.href), MIGRACIONES, LEY]; p.updated = DATE; }

  // Embassy guide: the steps in order, for people inside and outside Asunción.
  article(EMB).items.unshift(
    { id: 'pasos', title: 'Los pasos para pedir la visa', paragraphs: ['Primero completás el DS-160 en línea. Después pagás el arancel y reservás la cita en el sistema oficial, ais.usvisa-info.com, con tu propia cuenta. Por último vas a la entrevista en la embajada, en Asunción, salvo que las reglas vigentes te permitan renovar sin entrevista.'], links: [{ label: 'Cómo llenar el DS-160', href: DS }, { label: 'Pagar el arancel y agendar la cita', href: PAGO }] },
    { id: 'interior', title: 'Si viajás desde el interior', paragraphs: ['La entrevista se hace en Asunción aunque vivas en Ciudad del Este, Encarnación, Pedro Juan Caballero u otra ciudad. Antes de elegir la fecha, calculá el viaje, el tiempo de ingreso y la vuelta. Si van varias personas de la familia, revisá en el sistema si pueden coordinar las citas.'] });
  get(EMB).updated = DATE;

  // Passport guide: the official list, which the page only hinted at.
  article(PASS).items.unshift(
    { id: 'requisitos', title: 'Requisitos para mayores de edad', paragraphs: ['La página oficial del Departamento de Identificaciones pide una copia de la cédula de identidad vigente y el certificado de cumplimiento tributario o la constancia de no ser contribuyente. Si todavía tenés un pasaporte vigente, lo presentás para que anulen las hojas en blanco y te lo devuelven.', 'Si perdiste un pasaporte vigente, tenés que llevar la transcripción de la denuncia de extravío. La misma página indica que el pasaporte tiene una vigencia de 5 años. Consultamos esa página el 23 de diciembre de 2026; confirmá ahí el arancel y el plazo de entrega, porque encontramos importes distintos en otras publicaciones.'], links: [PASAPORTE] },
    { id: 'menores', title: 'Requisitos para menores de edad', paragraphs: ['Se presentan las copias de la cédula vigente del menor y de los padres. Si el menor va con uno solo de los padres o con su tutor, Identificaciones pide además la autorización para viajar expedida por el Juzgado de Paz o el Juzgado de la Niñez y la Adolescencia. Si van ambos padres, pueden firmar la autorización ahí mismo, en la División Pasaporte.'], links: [MENORES] });
  get(PASS).sources = [PASAPORTE, ...get(PASS).sources, MENORES];
  get(PASS).updated = DATE;
  get(PASS).label = 'Pasaporte paraguayo';
  get(PASS).breadcrumbs.at(-1).label = 'Pasaporte paraguayo';

  // UK: the ETA question has an official answer.
  const uk = g('viajar-al-reino-unido-desde-paraguay');
  article(uk).items[0].paragraphs.push('Dato verificado el 23 de diciembre de 2026: Paraguay figura en la lista oficial de nacionalidades que necesitan una ETA para viajar al Reino Unido sin visa. Pedila solo en gov.uk y confirmá ahí el costo y las excepciones antes de comprar el pasaje.');
  article(uk).items[0].paragraphs = article(uk).items[0].paragraphs.map(p => p.replace(' En este sitio no afirmamos una regla cerrada sobre eso, porque estas exigencias pueden cambiar con el tiempo y conviene leerlas siempre en la fuente original.', ' Estas exigencias pueden cambiar con el tiempo y conviene leerlas siempre en la fuente original.'));
  get(uk).updated = DATE;
}
