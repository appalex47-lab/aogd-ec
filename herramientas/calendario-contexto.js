/* Contexto de cada mes FUERA de las ventas (clima, temporada respiratoria, hábitos, regulación) para el Calendario comercial.
   No es dato de ventas: cada punto declara qué tan comprobado está, trae su fuente y se cruza en pantalla con lo que dicen las ventas.
   Mantenimiento: se revisa cada trimestre; una entrada nueva debe llevar certeza y, si es «verificado», fuente y fecha de consulta.
   Certeza: 'verificado' = hay fuente consultada · 'general' = conocimiento general del sector, sin fuente puntual · 'hipotesis' = por comprobar.
   Sugerencias (principios activos, marcas, tipos de producto) por categoría: son ideas de portafolio para PROBAR, de conocimiento general del sector. No están verificadas contra tu catálogo,
   su disponibilidad ni su clasificación de venta libre: Comercial y Regulatorio las confirman antes de promocionar. Estar presente cuenta aunque la categoría venda poco: es la prueba. */
(function (root) {
    'use strict';
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim();

    /* Categorías cuyos productos se pueden promocionar al público (venta libre y cuidado personal). Alta especialidad y prescripción NO entran:
       su publicidad va dirigida a profesionales de la salud. Es un supuesto editable: agrega o quita nombres tal como aparecen en Comercial. */
    const PROMOCIONABLES = ['Vitaminas , Minerales', 'Dermocosméticos', 'Cuidado Personal', 'Respiratorios', 'Analgésicos', 'Artículos de Medición', 'Material de Curación',
        'Cuidado Oral', 'Cuidado del Bebé', 'Bienestar Sexual', 'Nutrición', 'Sueros', 'Alergología'];
    const setPromo = new Set(PROMOCIONABLES.map(norm));
    const promocionable = cat => setPromo.has(norm(cat));


    // Ideas para probar por categoría de Comercial. tipo: 'activo' (principio activo), 'marca' (nombre comercial) o 'producto' (tipo de producto). buscar: textos para ver si ya aparece en tus productos.
    // excluir: textos que descartan una coincidencia por nombre (p. ej. un medicamento de prescripción que contiene el mismo activo).
    // Activo: `buscar` = el nombre del activo y `marcas` = marcas comerciales que lo contienen (conocimiento general del sector, sin validar contra tu catálogo: Comercial las confirma).
    // Un producto del catálogo que no dice el activo en su nombre (p. ej. Redoxon para vitamina C) se encuentra por su marca; en la lista se avisa «coincide por la marca».
    const a = (nombre, buscar, excluir, marcas) => { const propios = buscar || [nombre]; return { tipo: 'activo', nombre, propios, buscar: propios.concat(marcas || []), excluir: excluir || [] }; },
        m = (nombre, buscar, excluir) => { const b = buscar || [nombre]; return { tipo: 'marca', nombre, propios: b, buscar: b, excluir: excluir || [] }; },
        pr = (nombre, buscar) => { const b = buscar || [nombre]; return { tipo: 'producto', nombre, propios: b, buscar: b, excluir: [] }; };
    const SUGERENCIAS = {
        'Respiratorios': [a('Paracetamol + fenilefrina + clorfenamina', ['fenilefrina', 'clorfenamina'], [], ['tabcin', 'desenfriol', 'theraflu']), a('Ambroxol', ['ambroxol'], [], ['mucosolvan']), a('Bromhexina', ['bromhexina'], [], ['bisolvon']), a('Guaifenesina', ['guaifenesina'], [], ['robitussin']), a('Dextrometorfano', ['dextrometorfano'], [], ['robitussin']), a('N-acetilcisteína', ['acetilcisteina'], [], ['fluimucil']), pr('Solución nasal de agua de mar', ['agua de mar', 'solucion salina']),
            m('Vicks'), m('Tabcin'), m('Desenfriol'), m('Theraflu'), m('Bisolvon'), m('Mucosolvan'), m('Sterimar'), m('Strepsils')],
        'Analgésicos': [a('Paracetamol', ['paracetamol'], ['tramadol'], ['tempra', 'tylenol', 'panadol']), a('Ibuprofeno', ['ibuprofeno'], [], ['advil', 'motrin']), a('Naproxeno', ['naproxeno'], [], ['flanax', 'apronax']), a('Ácido acetilsalicílico', ['acetilsalicilico'], [], ['aspirina']), m('Tempra'), m('Advil'), m('Aspirina'), m('Flanax')],
        'Vitaminas , Minerales': [a('Vitamina C', ['vitamina c', 'ascorbico'], [], ['redoxon', 'cebion']), a('Vitamina D3', ['vitamina d', 'colecalciferol']), a('Zinc', ['zinc'], ['stresstabs']), a('Complejo B', ['complejo b'], [], ['neurobion', 'bedoyecta']), a('Magnesio'), a('Melatonina'),
            m('Redoxon'), m('Cebión', ['cebion']), m('Centrum'), m('Supradyn'), m('Berocca')],
        'Nutrición': [a('Electrolitos', ['electrolit'], [], ['pedialyte']), pr('Suplemento de proteína', ['proteina']), m('Pedialyte'), m('Ensure')],
        'Dermocosméticos': [a('Ceramidas', ['ceramida'], [], ['cerave']), a('Ácido hialurónico', ['hialuronico'], ['nasus', 'nasal']), a('Urea', ['urea'], [], ['urearepair']), a('Pantenol', ['pantenol'], [], ['bepanthen', 'cicaplast']), pr('Protector solar', ['protector solar', 'fps', 'spf']), m('CeraVe'), m('Cetaphil'), m('Eucerin'), m('La Roche-Posay', ['roche']), m('Avène', ['avene'], ['cleanance']), m('ISDIN')],
        'Cuidado Personal': [pr('Bálsamo labial', ['balsamo labial']), pr('Crema de manos', ['crema de manos']), m('Nivea'), m('Blistex'), m('Neutrogena')],
        'Artículos de Medición': [pr('Termómetro digital', ['termometro']), pr('Oxímetro de pulso', ['oximetro']), pr('Nebulizador', ['nebulizador']), pr('Glucómetro', ['glucometro']), pr('Baumanómetro', ['baumanometro']), m('Omron'), m('Accu-Chek', ['accu-chek', 'accu chek']), m('OneTouch')],
        'Alergología': [a('Loratadina', ['loratadina'], [], ['clarityne']), a('Cetirizina', ['cetirizina'], [], ['zyrtec']), a('Desloratadina', ['desloratadina'], [], ['aerius']), m('Clarityne'), m('Zyrtec')],
        'Gastroenterología': [a('Hidróxido de aluminio y magnesio', ['hidroxido de aluminio']), a('Carbonato de calcio'), a('Simeticona'), a('Subsalicilato de bismuto', ['bismuto']), pr('Probióticos', ['probiotico']), pr('Sales de rehidratación oral', ['rehidratacion']), m('Pepto-Bismol', ['pepto']), m('Gelusil'), m('Melox'), m('Gaviscon')]
    };

    /* Términos que NO tienen ningún SKU con ventas en el catálogo completo (consulta de solo lectura a las ventas, no solo el top 1,000). Es una foto con fecha: se vuelve a consultar cuando cambie el catálogo.
       Sirve para decir «sin SKU con ventas» en vez de «no está entre los 1,000 de mayor venta» cuando una idea no se encuentra. */
    const SIN_VENTAS = { consultada: '2026-12-28', ventana: 'los últimos 13 meses', terminos: ['acetilcisteina', 'fluimucil', 'aerius', 'ambroxol', 'apronax', 'bromhexina', 'cebion', 'cetirizina', 'colecalciferol', 'complejo b', 'desloratadina', 'dextrometorfano',
        'guaifenesina', 'magnesio', 'melatonina', 'onetouch', 'panadol', 'pantenol', 'robitussin', 'strepsils', 'supradyn', 'urearepair', 'vicks', 'vitamina d', 'crema de manos'] };
    /* Productos con categoría «promocionable» en los datos que se comunican como solo oferta, no como banner de venta libre (prescripción o alta especialidad mal clasificada).
       Lista inicial armada con lo que apareció en la lista del Calendario; la valida Regulatorio. Agrega o quita SKU aquí: {sku, motivo}.
       EXCLUIR_PATRONES descarta por el texto del nombre (inyectables y ampolletas suelen ser de prescripción). */
    const MOTIVO_RX = 'Prescripción o alta especialidad (confirmar con Regulatorio)';
    const EXCLUIR_SKU = [
        { sku: '7501109930555', motivo: MOTIVO_RX },   // Erleada (oncología)
        { sku: '7501072350305', motivo: MOTIVO_RX },   // Clexane (enoxaparina inyectable)
        { sku: '7501493802254', motivo: MOTIVO_RX },   // Finatak (inyectable)
        { sku: '7506335700156', motivo: MOTIVO_RX },   // Traxacord (inyectable)
        { sku: '7502209290808', motivo: MOTIVO_RX },   // Palexia Retard (opioide)
        { sku: '7502209291379', motivo: MOTIVO_RX },   // Versatis (parche de lidocaína)
        { sku: '8904091146772', motivo: MOTIVO_RX },   // Ryaltris (suspensión nasal de prescripción)
        { sku: '7501124184995', motivo: MOTIVO_RX },   // Bacmune (inmunoterapia)
        { sku: '7501124184988', motivo: MOTIVO_RX }    // Uromune (inmunoterapia)
    ];
    const EXCLUIR_PATRONES = [{ re: /\b(iny|inyectable|ampolleta|amp)\b/, motivo: 'Inyectable (por el nombre): suele ser de prescripción; confirmar con Regulatorio' }];
    const setSku = new Map(EXCLUIR_SKU.map(x => [String(x.sku).replace(/\.0$/, ''), x.motivo]));
    /* Motivo por el que un producto no se sugiere, o '' si puede sugerirse. */
    const excluido = (sku, producto) => { const k = String(sku || '').replace(/\.0$/, ''); if (setSku.has(k)) return setSku.get(k); const n = norm(producto); const p = EXCLUIR_PATRONES.find(x => x.re.test(n)); return p ? p.motivo : ''; };
    /* Cómo se comunica un producto: «banner» = venta libre (OTC, dermatología, medición...): banner específico de venta;
       «oferta» = todo lo demás (especialidad, prescripción, curaciones, nutrición clínica): solo se anuncia que se tiene y se vende, sin remedios ni claims. */
    const comunicacion = (cat, sku, producto) => promocionable(cat) && !excluido(sku, producto) ? 'banner' : 'oferta';
    const COMUNICACION_ETQ = { banner: 'Banner específico (venta libre)', oferta: 'Solo oferta (lo tenemos, lo vendemos)' };
    const REGULATORIO = { texto: 'Salud y Fármacos · publicidad de medicamentos de prescripción', url: 'https://www.saludyfarmacos.org/?p=58791', consultada: '2026-12-28' };
    const CONTEXTO = {
        1: {
            nombre: 'enero',
            temas: [
                { id: 'ene-resp', titulo: 'La temporada respiratoria sigue activa', certeza: 'verificado', canal: 'publico', categorias: ['Respiratorios', 'Analgésicos'],
                  texto: 'La temporada oficial de influenza va de la semana 40 a la 20. En la CDMX 2025-26 el pico fue en la semana 51 y la transmisión más intensa llegó hasta los primeros días de enero: en enero aún hay casos, aunque el pico suele estar pasando.',
                  fuente: { texto: 'N+ · influenza en la CDMX, temporada 2025-2026', url: 'https://www.nmas.com.mx/ciudad-de-mexico/salud/cuando-pega-mas-la-influenza-en-cdmx-asi-se-comporto-en-la-temporada-2025-2026/', consultada: '2026-12-28' } },
                { id: 'ene-def', titulo: 'Defensas, energía y descanso al volver a la rutina', certeza: 'general', canal: 'publico', categorias: ['Vitaminas , Minerales', 'Nutrición'],
                  texto: 'Vitaminas y minerales de uso diario (C, D3, zinc, complejo B) por el frío y el regreso al trabajo y a la escuela; también melatonina o magnesio para retomar el sueño.',
                  aviso: 'Redacción de apoyo, sin prometer prevenir ni curar; valida el texto con Regulatorio.', fuente: null },
                { id: 'ene-piel', titulo: 'Piel seca por el frío', certeza: 'general', canal: 'publico', categorias: ['Dermocosméticos', 'Cuidado Personal'],
                  texto: 'Resequedad e irritación por el aire frío y el agua caliente: hidratantes, limpiadores suaves y protector solar (la radiación UV sigue en invierno).', fuente: null },
                { id: 'ene-casa', titulo: 'Monitoreo en casa', certeza: 'general', canal: 'publico', categorias: ['Artículos de Medición'],
                  texto: 'Termómetros, oxímetros, nebulizadores, glucómetros y baumanómetros: temporada respiratoria y chequeos de inicio de año.', fuente: null },
                { id: 'ene-alerg', titulo: 'Rinitis y alergias de invierno', certeza: 'general', canal: 'publico', categorias: ['Alergología'],
                  texto: 'En el frío se pasa más tiempo en interiores y aumentan el polvo y los ácaros, que agravan la rinitis alérgica.', fuente: null },
                { id: 'ene-dig', titulo: 'Digestivo tras las fiestas', certeza: 'general', canal: 'validar', categorias: ['Gastroenterología'],
                  texto: 'Gastritis, reflujo e indigestión por las cenas de diciembre: antiácidos y probióticos de venta libre.',
                  aviso: 'Gastroenterología es en su mayoría de prescripción: promociona solo lo de venta libre.', fuente: null },
                { id: 'ene-met', titulo: 'Salud metabólica de año nuevo', certeza: 'hipotesis', canal: 'validar', categorias: ['Endocrinología'],
                  texto: 'Enero concentra propósitos de salud y chequeos. Se promociona solo lo que tiene indicación de control metabólico aprobada para publicidad al público; el resto de Endocrinología es de prescripción y va por canal profesional. Que enero sea el mes de mayor búsqueda no está comprobado.',
                  aviso: 'Valida el texto con Regulatorio antes de publicarlo. La publicidad de prescripción se dirige a profesionales de la salud (fuente secundaria; el artículo exacto no se confirmó).', fuente: REGULATORIO }
            ]
        }
    };
    const temas = mm => (CONTEXTO[mm] && CONTEXTO[mm].temas) || [];
    /* Título de la oferta o temporalidad a la que pertenece una categoría en el mes (p. ej. «La temporada respiratoria sigue activa»); sin tema del mes, «Otros de mayor venta del mes». */
    const OTROS_TEMA = 'Otros de mayor venta del mes';
    const temaDe = (cat, mm) => { const t = temas(mm).find(x => x.categorias.some(c => norm(c) === norm(cat))); return t ? t.titulo : OTROS_TEMA; };
    /* Ficha para pauta y redes de cada tema: PROPUESTA de redacción (no es dato): mensaje central, imagen sugerida, a quién y dónde va. Comercial y Regulatorio la validan. */
    const DONDE = ['Home', 'Redes (orgánico)', 'Pauta (prueba pequeña; sube la inversión solo si los primeros días venden)'];
    const EVITAR = 'No usar «cura», «previene», «garantiza», «control» ni «remedio»; sin cifras de eficacia ni antes y después; no nombrar enfermedades ni prometer alivio. Valida el texto final con Regulatorio.';
    const FICHAS = {
        'ene-resp': { mensaje: 'La temporada de frío sigue: ten a la mano lo de casa.', imagen: 'Un botiquín o un buró con el producto a la vista, sin personas enfermas.', aQuien: 'Familias y adultos que siguen en temporada de frío y quieren tener botiquín en casa.', donde: DONDE },
        'ene-def': { mensaje: 'Retoma tu rutina con apoyo para tu día a día.', imagen: 'Una persona de vuelta al trabajo o a la escuela, con el producto en la mesa del desayuno.', aQuien: 'Adultos que vuelven a la oficina o a clases tras las fiestas y buscan vitaminas de uso diario.', donde: DONDE },
        'ene-piel': { mensaje: 'Cuida tu piel del frío: hidrata y protege cada día.', imagen: 'Manos o rostro con crema, luz de invierno; el producto al frente.', aQuien: 'Personas con la piel reseca por el aire frío y el agua caliente.', donde: DONDE },
        'ene-casa': { mensaje: 'Empieza el año con tus mediciones al día, en casa.', imagen: 'Un termómetro, oxímetro o baumanómetro sobre una mesa, sin mostrar resultados.', aQuien: 'Familias y adultos que hacen chequeos de inicio de año o miden en casa.', donde: DONDE },
        'ene-alerg': { mensaje: 'Más tiempo en interiores: cuida tu espacio y tu comodidad.', imagen: 'Una sala ordenada con ventana; el producto discreto.', aQuien: 'Personas con alergias que pasan más tiempo en interiores en invierno.', donde: DONDE },
        'ene-dig': { mensaje: 'Después de las fiestas, lo básico para tu botiquín.', imagen: 'Una mesa con botiquín básico: antiácido, suero y analgésico.', aQuien: 'Adultos y familias que quieren un botiquín completo tras las cenas de diciembre.', donde: ['Home (solo productos de venta libre)', 'Redes (orgánico)'] },
        'ene-met': { mensaje: 'Sin mensaje al público hasta que Regulatorio lo valide.', imagen: 'No aplica hasta la validación.', aQuien: 'No aplica hasta la validación.', donde: ['Solo canal profesional hasta la validación'] }
    };
    const fichaTema = id => FICHAS[id] || null;
    const sugerencias = cat => SUGERENCIAS[Object.keys(SUGERENCIAS).find(k => norm(k) === norm(cat))] || [];
    /* Ideas «Para probar» de un mes como lista plana: una por categoría y sugerencia, con el motivo del tema. filtro: qué categorías entran (p. ej. solo las promocionables). */
    function ideasDelMes(mm, filtro) {
        const out = [], visto = new Set();
        temas(mm).forEach(t => t.categorias.forEach(c => { if (filtro && !filtro(c)) return;
            sugerencias(c).forEach(x => { const k = norm(c) + '|' + x.nombre; if (visto.has(k)) return; visto.add(k); out.push({ nombre: x.nombre, tipo: x.tipo, buscar: x.buscar, propios: x.propios || x.buscar, excluir: x.excluir || [], categoria: c, motivo: t.titulo }); }); }));
        return out;
    }
    const API = { PROMOCIONABLES, promocionable, norm, CONTEXTO, SUGERENCIAS, SIN_VENTAS, EXCLUIR_SKU, EXCLUIR_PATRONES, excluido, comunicacion, COMUNICACION_ETQ, temas, temaDe, OTROS_TEMA, fichaTema, EVITAR, DONDE, sugerencias, ideasDelMes };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioContexto = API;
})(typeof window !== 'undefined' ? window : globalThis);
