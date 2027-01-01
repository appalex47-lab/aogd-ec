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
        'Gastroenterología': [a('Hidróxido de aluminio y magnesio', ['hidroxido de aluminio']), a('Carbonato de calcio'), a('Simeticona'), a('Subsalicilato de bismuto', ['bismuto']), pr('Probióticos', ['probiotico']), pr('Sales de rehidratación oral', ['rehidratacion']), m('Pepto-Bismol', ['pepto']), m('Gelusil'), m('Melox'), m('Gaviscon')],
        // Ideas de conocimiento general del sector para las categorías que antes no traían: son PROPUESTAS para probar; Comercial confirma disponibilidad y Regulatorio la clasificación.
        'Sueros': [pr('Suero oral listo para beber', ['suero oral', 'rehidratacion']), pr('Sales de rehidratación oral en polvo', ['sales de rehidratacion', 'polvo rehidratante']), pr('Bebida con electrolitos', ['electrolit']), m('Electrolit'), m('Pedialyte'), m('Suerox')],
        'Cuidado del Bebé': [pr('Pañales', ['pañal', 'panal']), pr('Toallitas húmedas', ['toallita']), pr('Crema para rozaduras', ['rozadura', 'crema para pañal']), a('Óxido de zinc', ['oxido de zinc'], [], ['hipoglos', 'desitin']), pr('Solución salina nasal en monodosis', ['monodosis', 'solucion salina']), pr('Biberones y chupones', ['biberon', 'chupon']), m('Huggies'), m('Pampers'), m('Hipoglós', ['hipoglos'])],
        'Cuidado Oral': [pr('Pasta dental', ['pasta dental', 'crema dental']), pr('Cepillo dental', ['cepillo dental']), pr('Cepillo infantil', ['cepillo infantil']), pr('Enjuague bucal', ['enjuague bucal']), pr('Hilo dental', ['hilo dental']), pr('Pasta para dientes sensibles', ['sensibles', 'sensibilidad']), m('Colgate'), m('Oral-B', ['oral-b', 'oral b']), m('Sensodyne'), m('Listerine')],
        'Material de Curación': [pr('Gasas estériles', ['gasa']), pr('Vendas', ['venda']), pr('Cinta adhesiva micropore', ['micropore', 'cinta adhesiva']), pr('Banditas adhesivas', ['bandita', 'curita', 'banda adhesiva']), pr('Algodón', ['algodon']), a('Yodopovidona', ['yodopovidona'], [], ['isodine', 'dermodine']), pr('Gel antibacterial', ['gel antibacterial']), pr('Guantes de nitrilo', ['guante'])],
        'Bienestar Sexual': [pr('Preservativos', ['preservativo', 'condon']), pr('Lubricantes íntimos', ['lubricante']), pr('Pruebas de embarazo', ['prueba de embarazo']), m('Durex'), m('Trojan'), m('Sico')]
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
    /* Clave de SKU: la misma función que usa calendario-copiar.js para unificar historiales (calendario-sku.js). La exclusión no depende del formato del código. */
    const claveSku = ((typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./calendario-sku.js') : root.CalendarioSku).claveSku;
    const setSku = new Map(EXCLUIR_SKU.map(x => [claveSku(x.sku), x.motivo]));
    /* Motivo por el que un producto no se sugiere, o '' si puede sugerirse. */
    const excluido = (sku, producto) => { const k = claveSku(sku); if (setSku.has(k)) return setSku.get(k); const n = norm(producto); const p = EXCLUIR_PATRONES.find(x => x.re.test(n)); return p ? p.motivo : ''; };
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
    /* Ficha de activación comercial onsite (E-commerce y App) de cada tema: PROPUESTA de redacción (no es dato): mensaje central, imagen sugerida, a quién y en qué módulo del sitio y la App va. Comercial y Regulatorio la validan. */
    const DONDE = ['Home y App: hero o carrusel de temporada', 'Navegación: acceso rápido o módulo de categoría'];
    const EVITAR = 'No usar «cura», «previene», «garantiza», «control» ni «remedio»; sin cifras de eficacia ni antes y después; no nombrar enfermedades ni prometer alivio. Valida el texto final con Regulatorio.';
    const FICHAS = {
        'ene-resp': { mensaje: 'La temporada de frío sigue: ten a la mano lo de casa.', imagen: 'Un botiquín o un buró con el producto a la vista, sin personas enfermas.', aQuien: 'Familias y adultos que siguen en temporada de frío y quieren tener botiquín en casa.', donde: DONDE },
        'ene-def': { mensaje: 'Retoma tu rutina con apoyo para tu día a día.', imagen: 'Una persona de vuelta al trabajo o a la escuela, con el producto en la mesa del desayuno.', aQuien: 'Adultos que vuelven a la oficina o a clases tras las fiestas y buscan vitaminas de uso diario.', donde: DONDE },
        'ene-piel': { mensaje: 'Cuida tu piel del frío: hidrata y protege cada día.', imagen: 'Manos o rostro con crema, luz de invierno; el producto al frente.', aQuien: 'Personas con la piel reseca por el aire frío y el agua caliente.', donde: DONDE },
        'ene-casa': { mensaje: 'Empieza el año con tus mediciones al día, en casa.', imagen: 'Un termómetro, oxímetro o baumanómetro sobre una mesa, sin mostrar resultados.', aQuien: 'Familias y adultos que hacen chequeos de inicio de año o miden en casa.', donde: DONDE },
        'ene-alerg': { mensaje: 'Más tiempo en interiores: cuida tu espacio y tu comodidad.', imagen: 'Una sala ordenada con ventana; el producto discreto.', aQuien: 'Personas con alergias que pasan más tiempo en interiores en invierno.', donde: DONDE },
        'ene-dig': { mensaje: 'Después de las fiestas, lo básico para tu botiquín.', imagen: 'Una mesa con botiquín básico: antiácido, suero y analgésico.', aQuien: 'Adultos y familias que quieren un botiquín completo tras las cenas de diciembre.', donde: ['Home y App (solo productos de venta libre)', 'Navegación: módulo de categoría'] },
        'ene-met': { mensaje: 'Sin mensaje al público hasta que Regulatorio lo valide.', imagen: 'No aplica hasta la validación.', aQuien: 'No aplica hasta la validación.', donde: ['Solo navegación de alta especialidad hasta la validación; sin mensaje promocional al público'] }
    };
    /* ---- Febrero a diciembre: mismo método que enero. Cada tema trae certeza, fuente con fecha de consulta (si es «verificado») y su ficha de activación onsite (propuesta). ---- */
    const CONSULTA = '2026-12-30', S_ = (texto, url) => ({ texto, url, consultada: CONSULTA });
    const F_INFLUENZA = S_('SSA CDMX · informe semanal de influenza (temporada: semana 40 a semana 20)', 'https://sersalud.cdmx.gob.mx/sspcdmx/Documentos/direccion/demp/Informe%20semanal%20de%20influenza/2025/INFORME%20SEMANAL%20DE%20INFLUENZA%2049%20del%202025.pdf');
    const F_POLEN = S_('Milenio · temporada de polen en la CDMX (Semarnat): de mediados de febrero a las lluvias', 'https://amp.milenio.com/ciencia-y-salud/temporada-alergias-mexico-sintomas-causas-remedios');
    const F_POLEN2 = S_('Posta · calendario de polen: árboles de febrero a abril, gramíneas en mayo y junio, malezas de abril a septiembre', 'https://www.posta.com.mx/share/alergia-primaveral-como-afecta-a-los-regios/vl1546072');
    const F_CALOR = S_('N+ · temporada de calor 2026 (semana epidemiológica 12 a 40; arrancó el 26 de marzo)', 'https://www.nmas.com.mx/salud/muerte-golpe-calor-mexico-2026-que-estados-reportan-mas-casos-y-decesos-hoy-6-mayo-2026/');
    const F_LLUVIA = S_('Milenio · lluvias y dengue (ciclones: 15 de mayo en el Pacífico y 1 de junio en el Atlántico; lluvias hasta el 30 de noviembre)', 'https://amp.milenio.com/estados/temporada-lluvias-clima-facilita-propagacion-dengue');
    const F_DENGUE = S_('UnoTV · el dengue suele tener su pico entre septiembre y octubre (Panorama Epidemiológico de Dengue, SSA)', 'https://www.unotv.com/salud/alerta-por-temporada-de-dengue-casos-pueden-aumentar-en-septiembre-y-octubre/');
    const F_SEP = S_('El Financiero · calendario SEP 2026-2027: el ciclo escolar inicia el lunes 31 de agosto de 2026', 'https://www.elfinanciero.com.mx/nacional/2026/07/15/sep-publica-calendario-oficial-2026-2027-cuando-inicia-el-proximo-ciclo-escolar/');
    const F_OPS = S_('OPS · calendario de fechas de salud 2026 (hipertensión 17 de mayo, diabetes 14 de noviembre, octubre: cáncer de mama)', 'https://www.paho.org/sites/default/files/2025-12/2026-paho-press-calendar-es.pdf');
    const F_FRIO = S_('El Universal · la SSA pide medidas preventivas ante las bajas temperaturas de la temporada invernal', 'https://www.eluniversal.com.mx/nacion/ssa-llama-a-tomar-medidas-preventivas-ante-bajas-temperaturas-pide-proteger-salud-por-temporada-invernal/');
    const tm = (id, titulo, certeza, canal, categorias, texto, fuente, aviso) => { const o = { id, titulo, certeza, canal, categorias, texto, fuente: fuente || null }; if (aviso) o.aviso = aviso; return o; };
    const fi = (mensaje, imagen, aQuien, donde) => ({ mensaje, imagen, aQuien, donde: donde || DONDE });
    const SOLO_HOME = ['Home y App (solo productos de venta libre)', 'Navegación: módulo de categoría'];
    const AVISO_FECHA = 'Fecha comercial: confirma la fecha oficial del año antes de planear la activación en el sitio y la App.';
    const MESES_EXTRA = {
        2: { nombre: 'febrero', temas: [
            tm('feb-resp', 'La temporada respiratoria sigue activa hasta la semana 20', 'verificado', 'publico', ['Respiratorios', 'Analgésicos'], 'La vigilancia de influenza de la Secretaría de Salud va de la semana 40 a la 20 del año siguiente, así que en febrero la temporada sigue activa.', F_INFLUENZA),
            tm('feb-alerg', 'Empiezan las alergias de primavera', 'verificado', 'publico', ['Alergología', 'Respiratorios'], 'En la Ciudad de México la temporada de polen empieza hacia mediados de febrero y termina con las lluvias. Los árboles polinizan de febrero a abril.', F_POLEN),
            tm('feb-amor', 'Día del Amor y la Amistad (14 de febrero)', 'general', 'publico', ['Bienestar Sexual', 'Cuidado Personal'], 'Fecha de regalo y de cuidado personal: bienestar íntimo, cuidado de la piel y de los labios.', null, 'Bienestar Sexual: texto sobrio, validado por Regulatorio.'),
            tm('feb-piel', 'Piel y labios todavía resecos', 'general', 'publico', ['Dermocosméticos', 'Cuidado Personal'], 'Febrero aún es frío en buena parte del país: hidratación diaria y protector solar.')] },
        3: { nombre: 'marzo', temas: [
            tm('mar-alerg', 'Pico de polen de los árboles', 'verificado', 'publico', ['Alergología', 'Respiratorios'], 'Los árboles polinizan de febrero a abril y la temporada de polen sigue hasta que llegan las lluvias.', F_POLEN2),
            tm('mar-calor', 'Empieza la temporada de calor', 'verificado', 'publico', ['Sueros', 'Nutrición'], 'En México la temporada de calor va de la semana epidemiológica 12 a la 40. En 2026 arrancó el 26 de marzo: hidratación y sales de rehidratación.', F_CALOR),
            tm('mar-sol', 'Más radiación solar: protección diaria', 'general', 'publico', ['Dermocosméticos', 'Cuidado Personal'], 'Con la primavera sube la radiación: protector solar diario, hidratación y cuidado de los labios.'),
            tm('mar-clima', 'Mañanas frías y tardes calurosas', 'general', 'publico', ['Respiratorios', 'Analgésicos'], 'Los cambios bruscos de temperatura mantienen presentes las gripas y la garganta irritada.')] },
        4: { nombre: 'abril', temas: [
            tm('abr-calor', 'El calor ya corre: hidratación', 'verificado', 'publico', ['Sueros', 'Nutrición', 'Cuidado Personal'], 'La temporada de calor (semana 12 a 40) ya está activa en abril; en 2026 la Secretaría de Salud reportó 71 casos antes del 26 de marzo.', F_CALOR),
            tm('abr-sol', 'Protección solar para el calor', 'general', 'publico', ['Dermocosméticos', 'Cuidado Personal'], 'Radiación alta y más tiempo al aire libre: protector solar, aftersun y cuidado de los labios.'),
            tm('abr-alerg', 'Alergias: llegan las malezas', 'verificado', 'publico', ['Alergología', 'Respiratorios'], 'Las malezas empiezan a polinizar entre abril y mayo y siguen hasta septiembre, mientras terminan los árboles.', F_POLEN2),
            tm('abr-nino', 'Día del Niño (30 de abril)', 'general', 'publico', ['Cuidado del Bebé', 'Vitaminas , Minerales', 'Nutrición'], 'Fecha familiar: cuidado del bebé y del niño, vitaminas pediátricas y nutrición.')] },
        5: { nombre: 'mayo', temas: [
            tm('may-calor', 'Calor intenso: hidratación', 'verificado', 'publico', ['Sueros', 'Nutrición', 'Dermocosméticos'], 'La temporada de calor (semana 12 a 40) sigue activa: hidratación, sales y protección solar.', F_CALOR),
            tm('may-madres', 'Día de las Madres (10 de mayo)', 'general', 'publico', ['Cuidado Personal', 'Dermocosméticos', 'Vitaminas , Minerales'], 'Fecha de regalo: cuidado de la piel, cuidado personal y vitaminas.'),
            tm('may-hta', 'Día Mundial de la Hipertensión (17 de mayo)', 'verificado', 'publico', ['Artículos de Medición'], 'La OPS marca el 17 de mayo como día de la hipertensión: buena fecha para hablar de medir la presión en casa.', F_OPS, 'Solo equipos de medición; los medicamentos para la presión son de prescripción y no se anuncian.'),
            tm('may-hot', 'Hot Sale: fecha de comercio electrónico', 'hipotesis', 'publico', ['Artículos de Medición', 'Vitaminas , Minerales', 'Dermocosméticos'], 'Fecha comercial del comercio electrónico entre fines de mayo y junio; las fechas cambian cada año.', null, AVISO_FECHA)] },
        6: { nombre: 'junio', temas: [
            tm('jun-lluvia', 'Empiezan las lluvias y los mosquitos', 'verificado', 'publico', ['Cuidado Personal', 'Sueros'], 'Las lluvias intensas empiezan con la temporada de ciclones y duran hasta el 30 de noviembre; los mosquitos usan recipientes con agua para dejar huevos.', F_LLUVIA, 'Repelentes: confirma con Regulatorio que estén en venta libre en tu catálogo.'),
            tm('jun-calor', 'El calor sigue: hidratación', 'verificado', 'publico', ['Sueros', 'Nutrición', 'Dermocosméticos'], 'La temporada de calor (semana 12 a 40) sigue activa en junio: hidratación, sales y protector solar.', F_CALOR),
            tm('jun-padre', 'Día del Padre (tercer domingo de junio)', 'general', 'publico', ['Artículos de Medición', 'Cuidado Personal', 'Vitaminas , Minerales'], 'Fecha de regalo: equipos de medición para la casa, cuidado personal y vitaminas.'),
            tm('jun-alerg', 'Alergias: polen de gramíneas', 'verificado', 'publico', ['Alergología', 'Respiratorios'], 'Las gramíneas polinizan en mayo y junio y las malezas siguen hasta septiembre.', F_POLEN2),
            tm('jun-gastro', 'Lluvias y calor: cuidado con lo que se come', 'general', 'validar', ['Gastroenterología'], 'Con calor y lluvias aumentan las molestias del estómago por alimentos y agua: suero oral y probióticos de venta libre.', null, 'Gastroenterología es en su mayoría de prescripción: promociona solo lo de venta libre.')] },
        7: { nombre: 'julio', temas: [
            tm('jul-vacas', 'Vacaciones de verano: botiquín de viaje', 'general', 'publico', ['Material de Curación', 'Cuidado Personal', 'Analgésicos', 'Sueros'], 'Temporada de viajes y de familia: botiquín básico, curaciones, hidratación y analgésicos de venta libre.'),
            tm('jul-sol', 'Sol y vacaciones: protección solar', 'general', 'publico', ['Dermocosméticos', 'Cuidado Personal'], 'Más horas de sol en playa y alberca: protector solar, aftersun y cuidado de los labios.'),
            tm('jul-lluvia', 'Lluvias y mosquitos', 'verificado', 'publico', ['Cuidado Personal', 'Sueros'], 'El dengue sube con las lluvias y suele tener su pico entre septiembre y octubre; los mosquitos usan recipientes con agua.', F_DENGUE, 'Repelentes: confirma con Regulatorio que estén en venta libre en tu catálogo.'),
            tm('jul-calor', 'El calor sigue: hidratación', 'verificado', 'publico', ['Sueros', 'Nutrición'], 'La temporada de calor (semana 12 a 40) sigue activa en julio: hidratación y sales de rehidratación.', F_CALOR)] },
        8: { nombre: 'agosto', temas: [
            tm('ago-clases', 'Regreso a clases (31 de agosto de 2026)', 'verificado', 'publico', ['Vitaminas , Minerales', 'Nutrición', 'Cuidado Oral', 'Cuidado del Bebé'], 'El ciclo escolar 2026-2027 de educación básica empieza el lunes 31 de agosto: buen momento para vitaminas, cuidado oral y botiquín escolar.', F_SEP),
            tm('ago-resp', 'Con las clases vuelven los contagios entre niños', 'general', 'publico', ['Respiratorios', 'Analgésicos'], 'El regreso a las aulas suele traer gripas y fiebre en casa: botiquín y artículos de medición.'),
            tm('ago-lluvia', 'Lluvias y mosquitos', 'verificado', 'publico', ['Cuidado Personal', 'Sueros'], 'Las lluvias siguen hasta el 30 de noviembre y el dengue sube con ellas.', F_LLUVIA, 'Repelentes: confirma con Regulatorio que estén en venta libre en tu catálogo.'),
            tm('ago-def', 'Defensas y energía para la rutina escolar', 'general', 'publico', ['Vitaminas , Minerales', 'Nutrición'], 'Rutinas de sueño, desayuno y energía para volver a clases y al trabajo.')] },
        9: { nombre: 'septiembre', temas: [
            tm('sep-dengue', 'Pico de dengue: septiembre y octubre', 'verificado', 'publico', ['Cuidado Personal', 'Sueros'], 'Los casos de dengue suelen llegar a su pico entre septiembre y octubre, con las lluvias.', F_DENGUE, 'Repelentes: confirma con Regulatorio que estén en venta libre en tu catálogo.'),
            tm('sep-clases', 'Ya en clases: botiquín y defensas', 'general', 'publico', ['Respiratorios', 'Vitaminas , Minerales', 'Analgésicos'], 'Las clases ya empezaron: botiquín en casa y rutina de bienestar para los niños y los adultos.'),
            tm('sep-corazon', 'Día Mundial del Corazón (29 de septiembre)', 'general', 'publico', ['Artículos de Medición'], 'Fecha para hablar de medir la presión y el peso en casa.', null, 'Solo equipos de medición; los medicamentos de Cardiología son de prescripción y no se anuncian.'),
            tm('sep-clima', 'Cambio de estación', 'general', 'publico', ['Alergología', 'Respiratorios'], 'Los cambios de clima del otoño traen resfriados y molestias de nariz.'),
            tm('sep-patrias', 'Fiestas patrias (15 y 16 de septiembre)', 'general', 'validar', ['Gastroenterología', 'Sueros'], 'Comidas abundantes y reuniones: antiácidos de venta libre e hidratación.', null, 'Gastroenterología es en su mayoría de prescripción: promociona solo lo de venta libre.')] },
        10: { nombre: 'octubre', temas: [
            tm('oct-flu', 'Empieza la temporada de influenza (semana 40)', 'verificado', 'publico', ['Respiratorios', 'Analgésicos'], 'La temporada de influenza de la Secretaría de Salud empieza en la semana 40, a principios de octubre, y sigue hasta la semana 20 del año siguiente.', F_INFLUENZA, 'Vacunas: solo información, sin promoción de producto.'),
            tm('oct-def', 'Defensas antes del frío', 'general', 'publico', ['Vitaminas , Minerales', 'Nutrición'], 'Octubre es la antesala del frío: vitaminas de uso diario y nutrición.'),
            tm('oct-dengue', 'Dengue: sigue el pico', 'verificado', 'publico', ['Cuidado Personal', 'Sueros'], 'El pico del dengue suele darse entre septiembre y octubre.', F_DENGUE, 'Repelentes: confirma con Regulatorio que estén en venta libre en tu catálogo.'),
            tm('oct-piel', 'Cambio de estación: piel y cabello', 'general', 'publico', ['Dermocosméticos', 'Cuidado Personal'], 'El aire seco y el cambio de estación resecan la piel y el cabello.'),
            tm('oct-mama', 'Octubre, mes de sensibilización sobre el cáncer de mama', 'verificado', 'validar', ['Cuidado Personal'], 'La OPS incluye octubre entre los meses de sensibilización sobre el cáncer de mama: mensaje de información.', F_OPS, 'Solo información y sensibilización; sin promoción de productos de prescripción. Valida el texto con Regulatorio.')] },
        11: { nombre: 'noviembre', temas: [
            tm('nov-frio', 'Llega el frío: medidas de cuidado', 'verificado', 'publico', ['Respiratorios', 'Analgésicos', 'Vitaminas , Minerales'], 'Con las bajas temperaturas, la Secretaría de Salud pide medidas preventivas ante la temporada invernal.', F_FRIO),
            tm('nov-diabetes', 'Día Mundial de la Diabetes (14 de noviembre)', 'verificado', 'publico', ['Artículos de Medición'], 'La OPS marca el 14 de noviembre como día de la diabetes: fecha para hablar de medir la glucosa en casa.', F_OPS, 'Solo glucómetros y tiras de venta libre; los medicamentos de Endocrinología son de prescripción y no se anuncian.'),
            tm('nov-buenfin', 'El Buen Fin: fecha de comercio electrónico', 'hipotesis', 'publico', ['Artículos de Medición', 'Vitaminas , Minerales', 'Dermocosméticos', 'Cuidado Personal'], 'Fecha comercial de noviembre; las fechas cambian cada año.', null, AVISO_FECHA),
            tm('nov-piel', 'Piel seca por el frío', 'general', 'publico', ['Dermocosméticos', 'Cuidado Personal'], 'El aire frío y el agua caliente resecan la piel: hidratantes, limpiadores suaves y protector solar.')] },
        12: { nombre: 'diciembre', temas: [
            tm('dic-resp', 'Varios virus respiratorios circulan a la vez', 'verificado', 'publico', ['Respiratorios', 'Analgésicos', 'Artículos de Medición'], 'En diciembre varios virus respiratorios circulan al mismo tiempo y la Secretaría de Salud pide medidas preventivas ante el frío.', F_FRIO),
            tm('dic-def', 'Defensas y descanso en las fiestas', 'general', 'publico', ['Vitaminas , Minerales', 'Nutrición'], 'Más reuniones, menos sueño y frío: vitaminas de uso diario y nutrición.'),
            tm('dic-piel', 'Piel seca por el frío', 'general', 'publico', ['Dermocosméticos', 'Cuidado Personal'], 'Resequedad por el aire frío y el agua caliente: hidratantes y cuidado de los labios.'),
            tm('dic-regalo', 'Regalos de salud y cuidado', 'general', 'publico', ['Cuidado Personal', 'Artículos de Medición', 'Dermocosméticos'], 'Fecha de regalo: equipos de medición para la casa, cuidado personal y de la piel.'),
            tm('dic-dig', 'Posadas y cenas: digestivo', 'general', 'validar', ['Gastroenterología'], 'Cenas abundantes y menos horarios fijos: antiácidos y probióticos de venta libre.', null, 'Gastroenterología es en su mayoría de prescripción: promociona solo lo de venta libre.')] }
    };
    Object.assign(CONTEXTO, MESES_EXTRA);
    Object.assign(FICHAS, {
        'feb-resp': fi('La temporada de frío sigue: ten a la mano lo de casa.', 'Un botiquín o un buró con el producto a la vista, sin personas enfermas.', 'Familias y adultos que siguen en temporada de frío y quieren botiquín en casa.'),
        'feb-alerg': fi('Llega la primavera: cuida tu espacio y tu comodidad.', 'Una ventana abierta con luz de primavera; el producto discreto.', 'Personas con molestias de nariz en primavera.'),
        'feb-amor': fi('Un detalle para cuidarte y cuidar a quien quieres.', 'Un regalo sencillo en tonos suaves, sin escenas íntimas.', 'Parejas y amigos que buscan un detalle de cuidado personal.', SOLO_HOME),
        'feb-piel': fi('Hidrata tu piel y tus labios cada día.', 'Manos o rostro con crema; luz de invierno.', 'Personas con la piel y los labios resecos.'),
        'mar-alerg': fi('Primavera sin complicaciones: cuida tu comodidad.', 'Un parque con árboles y el producto al frente.', 'Personas con molestias de nariz en temporada de polen.'),
        'mar-calor': fi('Llega el calor: hidrátate bien.', 'Una botella de suero o agua con hielo, luz brillante.', 'Familias y personas que pasan tiempo al aire libre.'),
        'mar-sol': fi('Protégete del sol todos los días.', 'Una persona aplicando protector solar en el rostro.', 'Adultos y familias que salen más con la primavera.'),
        'mar-clima': fi('Cambios de clima: ten tu botiquín listo.', 'Un botiquín con un termómetro y un analgésico de venta libre.', 'Familias con niños y adultos mayores.'),
        'abr-calor': fi('Con el calor, hidrátate y cuídate.', 'Una botella fría sobre una mesa soleada.', 'Personas que trabajan o hacen deporte al aire libre.'),
        'abr-sol': fi('Protege tu piel del sol.', 'Una persona al aire libre con protector solar.', 'Adultos y familias que salen más con el calor.'),
        'abr-alerg': fi('Cuida tu comodidad en temporada de polen.', 'Un jardín con luz natural y el producto a un lado.', 'Personas con molestias de nariz en primavera.'),
        'abr-nino': fi('Para los más pequeños de la casa: cuidado y nutrición.', 'Un niño sonriendo con el producto en la mesa del desayuno.', 'Madres, padres y cuidadores.'),
        'may-calor': fi('Mayo caluroso: hidratación y protección.', 'Una botella fría, sombrero y protector solar.', 'Familias y personas al aire libre.'),
        'may-madres': fi('Un regalo para mamá: cuidado y bienestar.', 'Un regalo envuelto con crema o vitaminas a la vista.', 'Hijas e hijos que buscan un regalo de cuidado personal.'),
        'may-hta': fi('Mide tu presión en casa y lleva tu registro.', 'Un baumanómetro sobre una mesa, sin mostrar cifras.', 'Adultos y adultos mayores que miden su presión en casa.'),
        'may-hot': fi('Ofertas en tus productos de cuidado del hogar.', 'Banner de oferta limpio con los productos de mayor venta.', 'Clientes recurrentes y quienes comparan precios en línea.'),
        'jun-lluvia': fi('Lluvias en casa: cuida tu hogar y a tu familia.', 'Una ventana con lluvia y el producto en la repisa.', 'Familias en zonas de lluvias intensas.'),
        'jun-calor': fi('Calor y lluvia: hidrátate bien.', 'Una botella fría y fruta fresca.', 'Familias y personas al aire libre.'),
        'jun-padre': fi('Un detalle para papá: cuidado en casa.', 'Un regalo con un equipo de medición y una tarjeta.', 'Hijos e hijas que buscan un regalo útil.'),
        'jun-alerg': fi('Polen en el aire: cuida tu comodidad.', 'Un pasto verde con el producto al frente.', 'Personas con molestias de nariz en temporada de polen.'),
        'jun-gastro': fi('Con calor y lluvias, lo básico para tu botiquín.', 'Una mesa con suero oral y antiácido de venta libre.', 'Familias que quieren botiquín completo.', SOLO_HOME),
        'jul-vacas': fi('Viaja tranquilo con tu botiquín listo.', 'Una maleta abierta con botiquín compacto.', 'Familias que viajan en vacaciones.'),
        'jul-sol': fi('Disfruta el sol con protección.', 'Una persona en la playa con protector solar.', 'Familias y viajeros.'),
        'jul-calor': fi('El calor sigue: hidrátate bien.', 'Una botella fría sobre una mesa soleada.', 'Familias y personas al aire libre.'),
        'jul-lluvia': fi('Lluvias en casa: cuida tu hogar.', 'Una ventana con lluvia y el producto en la repisa.', 'Familias en zonas de lluvias.'),
        'ago-clases': fi('Regreso a clases: prepara su mochila y su rutina.', 'Una mochila escolar y un desayuno con vitaminas.', 'Madres, padres y cuidadores.'),
        'ago-resp': fi('Con las clases, ten tu botiquín listo.', 'Un botiquín junto a la mochila escolar.', 'Familias con niños en edad escolar.'),
        'ago-lluvia': fi('Lluvias en casa: cuida tu hogar.', 'Una ventana con lluvia y el producto en la repisa.', 'Familias en zonas de lluvias.'),
        'ago-def': fi('Energía y rutina para volver a clases.', 'Una mesa de desayuno con el producto.', 'Madres, padres y adultos que vuelven a su rutina.'),
        'sep-dengue': fi('Temporada de lluvias: cuida tu hogar.', 'Un patio ordenado sin recipientes con agua y el producto al frente.', 'Familias en zonas de lluvias.'),
        'sep-clases': fi('Ya en clases: botiquín listo en casa.', 'Un botiquín junto a la mochila escolar.', 'Familias con niños en edad escolar.'),
        'sep-corazon': fi('Mide en casa y lleva tu registro.', 'Un baumanómetro y una báscula sobre una mesa.', 'Adultos que miden su presión y su peso en casa.'),
        'sep-clima': fi('Cambio de estación: cuida tu comodidad.', 'Una ventana con hojas de otoño.', 'Personas con molestias de nariz en el cambio de clima.'),
        'sep-patrias': fi('Fiestas patrias: lo básico para tu botiquín.', 'Una mesa de fiesta con botiquín discreto.', 'Familias que organizan reuniones.', SOLO_HOME),
        'oct-flu': fi('Empieza la temporada de frío: ten tu botiquín al día.', 'Un botiquín con termómetro y un analgésico de venta libre.', 'Familias con niños y adultos mayores.'),
        'oct-def': fi('Prepárate para el frío con tu rutina de bienestar.', 'Una mesa de desayuno con vitaminas y fruta.', 'Adultos y familias.'),
        'oct-dengue': fi('Lluvias aún en casa: cuida tu hogar.', 'Un patio ordenado con el producto al frente.', 'Familias en zonas de lluvias.'),
        'oct-piel': fi('Cambio de estación: hidrata tu piel y tu cabello.', 'Manos con crema y luz de otoño.', 'Personas con la piel o el cabello resecos.'),
        'nov-frio': fi('Llega el frío: prepárate con tu botiquín.', 'Una bufanda sobre un botiquín abierto.', 'Familias con niños y adultos mayores.'),
        'nov-diabetes': fi('Mide tu glucosa en casa con equipos confiables.', 'Un glucómetro sobre una mesa, sin mostrar cifras.', 'Adultos que ya miden su glucosa en casa.'),
        'nov-buenfin': fi('El Buen Fin: ofertas en tus productos de cuidado.', 'Banner de oferta limpio con los productos de mayor venta.', 'Clientes recurrentes y quienes comparan precios en línea.'),
        'nov-piel': fi('Hidrata tu piel del frío.', 'Manos con crema; luz de invierno.', 'Personas con la piel reseca por el frío.'),
        'dic-resp': fi('Temporada de frío: ten a la mano lo de casa.', 'Un botiquín con termómetro y un oxímetro.', 'Familias y adultos mayores.'),
        'dic-def': fi('Cuídate en las fiestas: energía y descanso.', 'Una mesa navideña con el producto discreto.', 'Adultos y familias que se reúnen.'),
        'dic-piel': fi('Cuida tu piel del frío.', 'Manos con crema; luz de invierno.', 'Personas con la piel reseca por el frío.'),
        'dic-regalo': fi('Un regalo de cuidado para quien más quieres.', 'Un regalo envuelto con producto de cuidado a la vista.', 'Quienes buscan un regalo útil.'),
        'dic-dig': fi('Posadas y cenas: lo básico para tu botiquín.', 'Una mesa de posada con botiquín discreto.', 'Familias que organizan cenas.', SOLO_HOME)
    });
    /* ---- Festividades y fechas de salud (marzo a diciembre): se suman al final de los temas del mes, así no mueven los textos del Home. Certeza «general» = fecha conocida; «hipotesis» = fecha móvil o comercial por confirmar. ---- */
    const FESTIVIDADES = {
        3: [tm('mar-mujer', 'Día Internacional de la Mujer (8 de marzo)', 'general', 'publico', ['Cuidado Personal', 'Dermocosméticos', 'Vitaminas , Minerales', 'Bienestar Sexual'], 'Fecha de reconocimiento y de regalo: cuidado personal, de la piel y bienestar íntimo.', null, 'Bienestar Sexual: texto sobrio, validado por Regulatorio.'),
            tm('mar-santa', 'Semana Santa (fecha móvil; en 2027, del 21 al 28 de marzo)', 'hipotesis', 'publico', ['Material de Curación', 'Sueros', 'Dermocosméticos', 'Cuidado Personal'], 'Vacaciones y viajes: botiquín de viaje, hidratación y protección solar.', null, 'La fecha cambia cada año (marzo o abril): confírmala antes de planear la activación en el sitio y la App.')],
        4: [tm('abr-salud', 'Día Mundial de la Salud (7 de abril)', 'general', 'publico', ['Artículos de Medición', 'Vitaminas , Minerales'], 'Fecha para hablar de revisar tu bienestar en casa: mediciones y suplementos de uso diario.')],
        5: [tm('may-maestro', 'Día del Maestro (15 de mayo)', 'general', 'publico', ['Cuidado Personal', 'Dermocosméticos', 'Vitaminas , Minerales'], 'Fecha de regalo y de agradecimiento: cuidado personal, de la piel y vitaminas.')],
        8: [tm('ago-lactancia', 'Semana Mundial de la Lactancia Materna (1 al 7 de agosto)', 'general', 'publico', ['Cuidado del Bebé', 'Nutrición', 'Vitaminas , Minerales'], 'Fecha para acompañar a mamá y al bebé: cuidado de la piel del bebé y vitaminas.', null, 'Solo cuidado de mamá y bebé: sin comparar con fórmulas ni dar consejos de alimentación.'),
            tm('ago-abuelos', 'Día de los Abuelos (28 de agosto)', 'general', 'publico', ['Artículos de Medición', 'Vitaminas , Minerales', 'Nutrición', 'Cuidado Personal'], 'Fecha familiar: regalos útiles de cuidado, medición en casa y suplementos de uso diario.')],
        10: [tm('oct-manos', 'Día Mundial del Lavado de Manos (15 de octubre)', 'general', 'publico', ['Material de Curación', 'Cuidado Personal'], 'Fecha de higiene en casa: gel antibacterial, jabón y cuidado de la piel de las manos.'),
            tm('oct-hallo', 'Halloween (31 de octubre)', 'general', 'publico', ['Cuidado Oral', 'Cuidado Personal'], 'Fecha de dulces: cuidado de la sonrisa e higiene bucal de toda la familia.')],
        11: [tm('nov-muertos', 'Día de Muertos (1 y 2 de noviembre)', 'general', 'publico', ['Cuidado Personal', 'Dermocosméticos'], 'Fecha de reunión familiar: cuidado personal y de la piel.'),
            tm('nov-bf', 'Black Friday y Cyber Monday (fin de noviembre)', 'hipotesis', 'publico', ['Artículos de Medición', 'Vitaminas , Minerales', 'Dermocosméticos', 'Cuidado Personal'], 'Fechas comerciales del comercio electrónico al cierre de noviembre; las fechas cambian cada año.', null, AVISO_FECHA)],
        12: [tm('dic-navidad', 'Navidad y Año Nuevo (24 y 31 de diciembre)', 'general', 'publico', ['Cuidado Personal', 'Dermocosméticos', 'Vitaminas , Minerales', 'Cuidado Oral'], 'Reuniones y regalos: cuidado de la piel, de la sonrisa y bienestar de uso diario.')]
    };
    Object.keys(FESTIVIDADES).forEach(m => CONTEXTO[m].temas.push(...FESTIVIDADES[m]));
    Object.assign(FICHAS, {
        'mar-mujer': fi('Un momento para ti: cuidado y bienestar.', 'Una mujer con su rutina de cuidado, luz natural; el producto al frente.', 'Mujeres adultas y quienes buscan un regalo de cuidado.'),
        'mar-santa': fi('Vacaciones listas: lleva tu botiquín de viaje.', 'Una maleta abierta con botiquín, protector solar y una botella.', 'Familias que viajan en Semana Santa.'),
        'abr-salud': fi('Cuida tu bienestar desde casa.', 'Un termómetro o baumanómetro y vitaminas sobre una mesa, sin mostrar cifras.', 'Adultos y familias que revisan su salud en casa.'),
        'may-maestro': fi('Gracias, maestra, maestro: un detalle de cuidado.', 'Un regalo sencillo con crema o vitaminas y una tarjeta.', 'Familias y alumnos que buscan un detalle.'),
        'ago-lactancia': fi('Para mamá y bebé: cuidado suave de todos los días.', 'Una mamá con su bebé, luz cálida; el producto discreto.', 'Madres, padres y cuidadores.'),
        'ago-abuelos': fi('Para los abuelos: cuidado y compañía.', 'Una persona mayor con su familia y el producto sobre la mesa.', 'Hijos y nietos que buscan un regalo útil.'),
        'oct-mama': fi('Cuida tu piel y tu bienestar cada día.', 'Una rutina de cuidado de la piel en tonos suaves; el producto al frente.', 'Mujeres adultas.'),
        'oct-manos': fi('Manos limpias y cuidadas, en casa y fuera.', 'Un lavabo con jabón y crema de manos.', 'Familias y personas que pasan el día fuera de casa.'),
        'oct-hallo': fi('Después de los dulces, sonrisa cuidada.', 'Un cepillo y pasta dental junto a un tazón de dulces.', 'Familias con niños.'),
        'nov-muertos': fi('Una fecha para reunirse: cuida de ti y de los tuyos.', 'Una mesa familiar con velas; el producto discreto.', 'Familias.'),
        'nov-bf': fi('Ofertas en tu cuidado de todos los días.', 'Banner de oferta limpio con los productos de mayor venta.', 'Clientes recurrentes y quienes comparan precios en línea.'),
        'dic-navidad': fi('Estas fiestas, cuida tu piel y tu sonrisa.', 'Una mesa de fiesta con un regalo de cuidado personal.', 'Familias y quienes buscan un regalo de cuidado.')
    });
    /* Textos del Home por tema (febrero a diciembre): PROPUESTA de redacción para la parrilla, en el mismo formato que los de enero. Comercial y Regulatorio los validan.
       Se usan los 4 primeros temas públicos del mes: T0 = hero (slide 3), banner doble izquierdo y carrusel 04; T1 = banner doble derecho; T2 y T3 = carruseles 06 y 07. */
    const ho = (hT, hS, hC, bT, bS, bC, car) => ({ hero: { titulo: hT, sub: hS, cta: hC }, banner: { titulo: bT, sub: bS, cta: bC }, carrusel: car }),
        bn = (t, s, c) => ({ banner: { titulo: t, sub: s, cta: c || 'Ver selección' } }), cr = t => ({ carrusel: t });
    const HOME = {
        'feb-resp': ho('Febrero aún es de frío: ten tu botiquín al día', 'Productos de venta libre para la temporada respiratoria.', 'Ver selección', 'Respira mejor este febrero', 'Soluciones nasales y productos de venta libre para la temporada.', 'Ver selección', 'Botiquín para la temporada de frío'),
        'feb-alerg': bn('Llegan las alergias de primavera', 'Productos de venta libre para la comodidad de tu nariz.'), 'feb-amor': cr('Un detalle por el Día del Amor y la Amistad'), 'feb-piel': cr('Piel y labios: hidratación diaria'),
        'mar-alerg': ho('Primavera con polen: cuida tu comodidad', 'Productos de venta libre para la temporada de alergias.', 'Ver selección', 'Primavera sin complicaciones', 'Productos para la comodidad de tu nariz en temporada de polen.', 'Ver selección', 'Alergias de primavera'),
        'mar-calor': bn('Llega el calor: hidrátate', 'Sueros y sales de rehidratación para los días calurosos.'), 'mar-sol': cr('Protección solar todos los días'), 'mar-clima': cr('Cambios de clima: botiquín listo'),
        'abr-calor': ho('Con el calor, hidrátate bien', 'Sueros, electrolitos y nutrición para los días calurosos.', 'Ver selección', 'Hidratación para el calor', 'Sueros y sales de rehidratación de venta libre.', 'Ver selección', 'Hidratación y calor'),
        'abr-sol': bn('Sol de primavera: protégete', 'Protectores solares y cuidado de los labios.'), 'abr-alerg': cr('Alergias: llegan las malezas'), 'abr-nino': cr('Día del Niño: cuidado y nutrición'),
        'may-calor': ho('Mayo caluroso: hidratación y protección', 'Sueros, electrolitos y protector solar.', 'Ver selección', 'Hidratación y protección solar', 'Lo básico para los días de más calor.', 'Ver selección', 'Calor intenso: hidratación'),
        'may-madres': bn('Un regalo para mamá', 'Cuidado de la piel, cuidado personal y vitaminas.'), 'may-hta': cr('Día Mundial de la Hipertensión: mide tu presión en casa'), 'may-hot': cr('Hot Sale: ofertas en el cuidado de tu hogar'),
        'jun-lluvia': ho('Llegan las lluvias: cuida tu hogar', 'Cuidado personal e hidratación para la temporada de lluvias.', 'Ver selección', 'Lluvias en casa', 'Cuidado personal e hidratación para la temporada.', 'Ver selección', 'Temporada de lluvias'),
        'jun-calor': bn('El calor sigue: hidrátate', 'Sueros, electrolitos y protector solar.'), 'jun-padre': cr('Un detalle para papá'), 'jun-alerg': cr('Alergias: polen de gramíneas'),
        'jul-vacas': ho('Vacaciones de verano: tu botiquín de viaje', 'Curaciones, hidratación y analgésicos de venta libre.', 'Ver selección', 'Viaja con tu botiquín listo', 'Lo básico para la maleta de las vacaciones.', 'Ver selección', 'Botiquín de viaje'),
        'jul-sol': bn('Sol y vacaciones', 'Protector solar, aftersun y cuidado de los labios.'), 'jul-lluvia': cr('Lluvias en casa'), 'jul-calor': cr('El calor sigue: hidratación'),
        'ago-clases': ho('Regreso a clases: prepara su rutina', 'Vitaminas, nutrición y cuidado oral para volver a clases.', 'Ver selección', 'Todo listo para el regreso a clases', 'Vitaminas, cuidado oral y botiquín escolar.', 'Ver selección', 'Regreso a clases'),
        'ago-resp': bn('Botiquín para la escuela', 'Productos de venta libre para tener en casa.'), 'ago-lluvia': cr('Lluvias en casa'), 'ago-def': cr('Energía para la rutina escolar'),
        'sep-dengue': ho('Temporada de lluvias: cuida tu hogar', 'Cuidado personal e hidratación para la temporada.', 'Ver selección', 'Lluvias en casa', 'Cuidado personal e hidratación para la temporada.', 'Ver selección', 'Temporada de lluvias'),
        'sep-clases': bn('Ya en clases: botiquín listo', 'Vitaminas y productos de venta libre para toda la familia.'), 'sep-corazon': cr('Día Mundial del Corazón: mide en casa'), 'sep-clima': cr('Cambio de estación'),
        'oct-flu': ho('Empieza la temporada de frío: botiquín al día', 'Productos de venta libre para la temporada respiratoria.', 'Ver selección', 'Prepárate para el frío', 'Productos de venta libre para tener en casa.', 'Ver selección', 'Temporada de frío'),
        'oct-def': bn('Defensas antes del frío', 'Vitaminas de uso diario y nutrición.'), 'oct-dengue': cr('Lluvias en casa'), 'oct-piel': cr('Cambio de estación: piel y cabello'),
        'nov-frio': ho('Llega el frío: prepara tu botiquín', 'Productos de venta libre para la temporada de frío.', 'Ver selección', 'El frío llega a casa', 'Botiquín, vitaminas y analgésicos de venta libre.', 'Ver selección', 'Llega el frío'),
        'nov-diabetes': bn('Día Mundial de la Diabetes: mide en casa', 'Glucómetros y tiras de venta libre.'), 'nov-buenfin': cr('El Buen Fin: ofertas en tu cuidado'), 'nov-piel': cr('Piel seca por el frío'),
        'dic-resp': ho('Diciembre: botiquín listo para el frío', 'Termómetros, oxímetros y productos de venta libre.', 'Ver selección', 'Temporada de frío en casa', 'Productos de venta libre para tener a la mano.', 'Ver selección', 'Temporada de frío'),
        'dic-def': bn('Energía y descanso en las fiestas', 'Vitaminas y nutrición de uso diario.'), 'dic-piel': cr('Piel seca por el frío'), 'dic-regalo': cr('Regalos de salud y cuidado')
    };
    const ACC = (n3, n5) => ['Nutrición Clínica', 'Monitoreo en Casa', n3, 'Vitaminas y Suplementos', n5, 'Curación y Cuidado'];
    const ACCESOS_MES = { 1: ACC('Invierno OTC', 'Piel de Invierno'), 2: ACC('Temporada Respiratoria', 'Piel y Labios'), 3: ACC('Alergias de Primavera', 'Sol y Piel'), 4: ACC('Calor e Hidratación', 'Sol y Piel'), 5: ACC('Calor e Hidratación', 'Regalos para Mamá'), 6: ACC('Temporada de Lluvias', 'Regalos para Papá'), 7: ACC('Botiquín de Viaje', 'Sol y Vacaciones'), 8: ACC('Regreso a Clases', 'Cuidado Oral'), 9: ACC('Temporada de Lluvias', 'Cambio de Estación'), 10: ACC('Temporada de Frío', 'Piel y Cabello'), 11: ACC('Llega el Frío', 'Piel Seca'), 12: ACC('Temporada de Frío', 'Regalos de Salud') };
    const homeTema = id => HOME[id] || null, accesosMes = mm => ACCESOS_MES[mm] || null, nombreMes = mm => (CONTEXTO[mm] && CONTEXTO[mm].nombre) || '';
    const fichaTema = id => FICHAS[id] || null;
    const sugerencias = cat => SUGERENCIAS[Object.keys(SUGERENCIAS).find(k => norm(k) === norm(cat))] || [];
    /* Ideas «Para probar» de un mes como lista plana: una por categoría y sugerencia, con el motivo del tema. filtro: qué categorías entran (p. ej. solo las promocionables). */
    function ideasDelMes(mm, filtro) {
        const out = [], visto = new Set();
        temas(mm).forEach(t => t.categorias.forEach(c => { if (filtro && !filtro(c)) return;
            sugerencias(c).forEach(x => { const k = norm(c) + '|' + x.nombre; if (visto.has(k)) return; visto.add(k); out.push({ nombre: x.nombre, tipo: x.tipo, buscar: x.buscar, propios: x.propios || x.buscar, excluir: x.excluir || [], categoria: c, motivo: t.titulo }); }); }));
        return out;
    }

    /* ---- Auditoría de fechas 2027. Cada tema con fecha lleva su certeza: confirmada oficialmente, calculable por calendario, estimada, pendiente de publicación oficial o referencia histórica de 2026. Consulta: 2026-12-30. ---- */
    const FECHA_CERT = { confirmada: 'Confirmada oficialmente para 2027', calculable: 'Calculable por calendario', estimada: 'Estimada', pendiente: 'Pendiente de publicación oficial', ref2026: 'Referencia histórica de 2026' };
    const F_FIJA = 'Fecha fija del calendario', F_SEP27 = S_('DOF · Acuerdo 07/07/26 de la SEP (publicado el 15 de julio de 2026): el ciclo 2026-2027 de educación básica termina el 9 de julio de 2027', 'https://sidof.segob.gob.mx/notas/5793645');
    const fe = (cert, fecha2027, fuente, nota, consultar) => ({ cert, fecha2027, fuente: fuente || null, nota: nota || '', consultar: consultar || '' });   // consultar: dónde se confirma lo pendiente
    const FECHAS = {
        'feb-amor': fe('calculable', '14 de febrero de 2027', F_FIJA), 'mar-mujer': fe('calculable', '8 de marzo de 2027', F_FIJA),
        'mar-santa': fe('calculable', 'Del 21 al 28 de marzo de 2027 (Domingo de Pascua: 28 de marzo)', 'Cálculo del Domingo de Pascua', 'El receso escolar oficial (DOF, Acuerdo 07/07/26) es del 22 de marzo al 3 de abril de 2027; una fuente estatal lo termina el 2 de abril. Confirma el último día en el DOF.'),
        'abr-nino': fe('calculable', '30 de abril de 2027', F_FIJA), 'abr-salud': fe('calculable', '7 de abril de 2027', F_FIJA),
        'may-madres': fe('calculable', '10 de mayo de 2027', F_FIJA), 'may-maestro': fe('calculable', '15 de mayo de 2027', F_FIJA), 'may-hta': fe('calculable', '17 de mayo de 2027', F_FIJA),
        'may-hot': fe('pendiente', 'Fecha 2027 pendiente de anuncio de la AMVO', null, 'Referencia 2026: del 25 de mayo al 2 de junio. Las tiendas citan el 24 de mayo de 2027, pero no hay anuncio oficial.', 'Sitio oficial del Hot Sale y comunicados de la AMVO'),
        'jun-padre': fe('calculable', '20 de junio de 2027 (tercer domingo)', F_FIJA),
        'jul-vacas': fe('confirmada', 'El ciclo escolar 2026-2027 termina el 9 de julio de 2027', F_SEP27),
        'ago-clases': fe('pendiente', 'Regreso a clases 2027-2028: pendiente del calendario SEP', null, 'Referencia 2026: 31 de agosto de 2026. La SEP aún no publica el ciclo 2027-2028.', 'Diario Oficial de la Federación y sitio de la SEP (calendario escolar 2027-2028)'),
        'ago-lactancia': fe('calculable', '1 al 7 de agosto de 2027', F_FIJA), 'ago-abuelos': fe('calculable', '28 de agosto de 2027', F_FIJA),
        'sep-patrias': fe('calculable', '15 y 16 de septiembre de 2027', F_FIJA), 'sep-corazon': fe('calculable', '29 de septiembre de 2027', F_FIJA),
        'oct-flu': fe('estimada', 'Semana epidemiológica 40 de 2027: alrededor del 4 de octubre', null, 'La regla (semana 40 a 20) viene de la SSA; la fecha exacta del primer informe 2027-2028 no está publicada.', 'Informe semanal de influenza de la SSA'),
        'oct-mama': fe('calculable', 'Todo octubre de 2027', F_FIJA), 'oct-manos': fe('calculable', '15 de octubre de 2027', F_FIJA), 'oct-hallo': fe('calculable', '31 de octubre de 2027', F_FIJA),
        'nov-muertos': fe('calculable', '1 y 2 de noviembre de 2027', F_FIJA), 'nov-diabetes': fe('calculable', '14 de noviembre de 2027', F_FIJA),
        'nov-buenfin': fe('pendiente', 'Fecha 2027 pendiente de anuncio oficial', null, 'Referencia 2026: del 13 al 17 de noviembre. El Buen Fin 2027 se anuncia meses antes; no hay fecha publicada.', 'Comunicados de la Secretaría de Economía y de Profeco'),
        'nov-bf': fe('calculable', 'Black Friday: 26 de noviembre de 2027; Cyber Monday: 29 de noviembre de 2027', 'Cálculo: viernes siguiente al cuarto jueves de noviembre (25 de noviembre de 2027)', 'Las campañas del sector pueden adelantar o extender los días.'),
        'dic-navidad': fe('calculable', '24 y 31 de diciembre de 2027', F_FIJA)
    };
    const CLIMA_EST = fe('estimada', 'Temporada estimada con fuentes de 2025 y 2026; no hay dato oficial para 2027', null, 'Las fechas de calor, lluvias, polen, dengue y frío cambian cada año con el clima.', 'Servicio Meteorológico Nacional y boletines epidemiológicos de la SSA');
    /* Fecha de un tema: la auditada o, si el tema tiene fuente y no fecha puntual, «estimada». Los temas sin fecha propia devuelven null. */
    const fechaTema = t => FECHAS[t.id] || (t.fuente ? CLIMA_EST : null);
    { const tt = (m, id) => CONTEXTO[m].temas.find(x => x.id === id);   // textos que traían fechas de 2026 como si fueran de 2027
        const a = tt(8, 'ago-clases'); a.titulo = 'Regreso a clases (ciclo 2027-2028)'; a.certeza = 'hipotesis'; a.texto = 'El regreso a clases es a fines de agosto: buen momento para vitaminas, cuidado oral y botiquín escolar. La fecha del ciclo 2027-2028 no está publicada; en 2026 fue el 31 de agosto.'; a.aviso = 'Fecha pendiente: la SEP aún no publica el calendario escolar 2027-2028. La fuente es la referencia de 2026.';
        const s = tt(3, 'mar-santa'); s.titulo = 'Semana Santa (en 2027, del 21 al 28 de marzo)'; s.certeza = 'general'; s.aviso = 'Las vacaciones escolares de Semana Santa 2027 difieren entre fuentes: confirma en el calendario oficial de la SEP.'; }
    /* ---- Prioridad P1 / P2 / P3. Base: el índice estacional del Calendario (venta por día de cada mes completo, sin el crecimiento anual, entre el promedio de todos los meses; 1.00 = mes típico).
       celdaFn(categoría) devuelve { idx, n (años observados), confianza ('una'|'baja'|'media'|'alta'), tipo ('pico'|'valle'|'normal'|null), relevante (la categoría está entre las que suman el 80 % de tu venta) }, o null sin datos.
       P1 = pico confirmado (≥2 años que coinciden, idx ≥ 1.12) en una categoría relevante. P2 = por encima de lo típico pero sin patrón confirmado o en una categoría de menor peso, o temporada con fuente verificada sin datos. P3 = lo demás.
       Límite: con un solo año de historia nunca hay P1. La popularidad de la fecha no cuenta. ---- */
    /* Categorías relevantes = las que reúnen el 80 % de la venta DE LAS CATEGORÍAS QUE SE PUEDEN PROMOVER EN EL SITIO. Con todas las categorías, el 80 % lo ocupan cuatro de especialidad (Endocrinología pesa 51 %) que no se promueven: ninguna categoría promocionable sería «relevante» y nunca habría P1. */
    const RELEVANCIA_ACUMULADA = 0.8;   // regla estructural (misma lógica 80/20 del Home); fuera de la configuración comercial
    function relevantes(ind, umbral) {
        const lim = umbral || RELEVANCIA_ACUMULADA, lista = (ind || []).filter(i => promocionable(i.categoria)).sort((a, b) => (b.venta || 0) - (a.venta || 0)), total = lista.reduce((s, i) => s + (i.venta || 0), 0), out = new Set(); let acc = 0;
        lista.forEach(i => { if (total > 0 && acc / total < lim) out.add(norm(i.categoria)); acc += i.venta || 0; }); return out;
    }
    /* Parámetro comercial INDICE_MIN_P2: viene de calendario-config.js (único lugar donde vive el valor). */
    const CFG = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./calendario-config.js') : root.CalendarioConfig;
    function prioridadTema(t, celdaFn) {
        const cel = t.categorias.map(c => { const x = celdaFn ? celdaFn(c) : null; if (x === null || x === undefined) return null; return typeof x === 'number' ? { cat: c, idx: x, n: null, confianza: 'desconocida', tipo: null, relevante: null } : Object.assign({ cat: c }, x); }).filter(x => x && x.idx !== null && x.idx !== undefined && isFinite(x.idx));
        const f = v => v.toFixed(2) + '×', picos = cel.filter(x => x.tipo === 'pico' && x.relevante === true).sort((a, b) => b.idx - a.idx);
        if (picos.length) { const x = picos[0]; return { p: 'P1', why: 'Prioridad estratégica: ' + x.cat + ' tiene un pico confirmado (' + f(x.idx) + ' su mes típico, ' + x.n + ' años que coinciden) y está entre las categorías que suman el 80 % de tu venta.' }; }
        const pico = cel.filter(x => x.tipo === 'pico').sort((a, b) => b.idx - a.idx)[0];
        if (pico) return { p: 'P2', why: 'Prioridad de crecimiento: ' + pico.cat + ' tiene pico confirmado (' + f(pico.idx) + '), pero es una categoría de menor peso en tu venta; no llega a P1.' };
        const sobre = cel.filter(x => x.idx >= CFG.valor('INDICE_MIN_P2')).sort((a, b) => b.idx - a.idx)[0];
        if (sobre) return { p: 'P2', why: 'Prioridad de crecimiento: ' + sobre.cat + ' vende ' + f(sobre.idx) + ' su mes típico, pero el patrón no está confirmado (' + (sobre.confianza === 'una' ? 'una sola observación' : sobre.confianza === 'desconocida' ? 'sin dato de confianza' : 'confianza ' + sobre.confianza) + '): es una oportunidad por validar, no un pico.' };
        if (t.certeza === 'verificado') return { p: 'P2', why: 'Prioridad de crecimiento: temporada con fuente verificada; ' + (cel.length ? 'las ventas del mes quedan dentro de lo típico: la fuente la respalda, tu historial todavía no.' : 'sin ventas históricas suficientes para medir el pico.') };
        return { p: 'P3', why: 'Activación táctica: ' + (cel.length ? 'las ventas del mes quedan dentro de lo típico (máximo ' + f(Math.max.apply(null, cel.map(x => x.idx))) + ', menos que el umbral de ' + f(CFG.valor('INDICE_MIN_P2')) + ')' : 'sin ventas históricas suficientes') + '; sirve para carruseles, banners secundarios o navegación.' };
    }
    /* ---- Contrato único de prioridad. Las tres vistas (título del tema, fila de la lista/Excel y bloque de la parrilla) llaman a estas funciones; ninguna calcula P1/P2/P3 por su cuenta.
       - Tema (título): prioridadTema. - Fila de la lista y del Excel: prioridadFila (la del tema de su categoría; P3 si el mes no tiene tema).
       - Bloque de la parrilla: prioridadBloque (P1 si el bloque es «base»: Top 10 real o crecimiento firme; si no, la del tema; P3 sin tema).
       Diferencia vigente y pendiente de decisión de Comercial: un bloque «base» es P1 en la parrilla aunque la fila del mismo SKU sea P2 o P3 en la lista. ---- */
    const PRIO_SIN_TEMA = Object.freeze({ p: 'P3', why: 'Activación táctica: sin tema de temporada en este mes; solo lo más vendido.' });
    const PRIO_BASE = Object.freeze({ p: 'P1', why: 'Prioridad estratégica: demanda comprobada, base de ingresos del año (Top 10 real o crecimiento firme).' });
    const PRIO_BLOQUE_SIN_TEMA = Object.freeze({ p: 'P3', why: 'Activación táctica: sin tema registrado para este mes.' });
    /* Prioridad contextual (acuerdo comercial): la del producto y la del bloque pueden ser distintas. La del producto (fila de la lista y del Excel) es la de su tema; la del bloque (parrilla)
       depende de la función del bloque en el Home. Ninguna fuerza a la otra. Estos rótulos son los que muestran las vistas. */
    const PRIORIDAD_ETIQUETA = Object.freeze({ producto: 'Prioridad del producto', tema: 'Prioridad del tema', bloque: 'Prioridad del bloque' });
    const temaDeCategoria = (temas, categoria) => (temas || []).find(t => t.categorias.some(c => norm(c) === norm(categoria))) || null;
    const prioridadFila = (t, celdaFn) => t ? prioridadTema(t, celdaFn) : Object.assign({}, PRIO_SIN_TEMA);
    const prioridadBloque = (base, t, celdaFn) => base ? Object.assign({}, PRIO_BASE) : t ? prioridadTema(t, celdaFn) : Object.assign({}, PRIO_BLOQUE_SIN_TEMA);
    const OBJETIVOS = ['Defender demanda existente', 'Incrementar visibilidad', 'Aprovechar crecimiento histórico', 'Desarrollar categorías', 'Facilitar descubrimiento', 'Mejorar navegación', 'Aprovechar estacionalidad', 'Impulsar venta cruzada', 'Facilitar acceso a productos especializados'];
    function objetivoTema(t) {
        if (t.canal === 'validar') return 'Facilitar acceso a productos especializados';
        if (/monitoreo/i.test(t.titulo)) return 'Facilitar descubrimiento';
        if (FECHAS[t.id] && !t.fuente && !/hot sale|buen fin|black friday/i.test(t.titulo)) return 'Incrementar visibilidad';
        return 'Aprovechar estacionalidad';
    }
    /* Indicadores de cada activación. «Disponible» = ya sale de tus datos de venta; «Requiere instrumentación» = hay que registrarlo en el sitio y la App; «Pendiente de información» = no hay registro. */
    const INDICADORES = [
        { n: 'Venta en pesos de los productos de la activación', estado: 'Disponible' }, { n: 'Unidades de los productos de la activación', estado: 'Disponible' },
        { n: 'Variación contra el mismo mes del año anterior (pesos y unidades)', estado: 'Disponible' }, { n: 'Desempeño por categoría y por SKU', estado: 'Disponible' },
        { n: 'Sesiones y conversión del sitio y la App', estado: 'Requiere instrumentación' }, { n: 'Clics en el módulo (hero, carrusel, banner, acceso rápido)', estado: 'Requiere instrumentación' },
        { n: 'Interacción con carruseles y banners', estado: 'Requiere instrumentación' }, { n: 'Venta atribuida al módulo', estado: 'Pendiente de información' }, { n: 'Incrementalidad y efecto causal de la activación', estado: 'Pendiente de información' }
    ];
    const NOTA_CAUSA = 'Un aumento de venta junto a la activación no prueba que el módulo lo causó: es una correlación hasta medirla con clics y comparación.';
    const API = { CONFIG: CFG, claveSku, FECHA_CERT, FECHAS, fechaTema, prioridadTema, prioridadFila, prioridadBloque, PRIORIDAD_ETIQUETA, temaDeCategoria, PRIO_BASE, PRIO_SIN_TEMA, PRIO_BLOQUE_SIN_TEMA, relevantes, RELEVANCIA_ACUMULADA, OBJETIVOS, objetivoTema, INDICADORES, NOTA_CAUSA, PROMOCIONABLES, promocionable, norm, CONTEXTO, SUGERENCIAS, SIN_VENTAS, EXCLUIR_SKU, EXCLUIR_PATRONES, excluido, comunicacion, COMUNICACION_ETQ, temas, temaDe, OTROS_TEMA, fichaTema, homeTema, accesosMes, nombreMes, EVITAR, DONDE, sugerencias, ideasDelMes };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioContexto = API;
})(typeof window !== 'undefined' ? window : globalThis);
