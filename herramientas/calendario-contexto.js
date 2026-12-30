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
    /* ---- Febrero a diciembre: mismo método que enero. Cada tema trae certeza, fuente con fecha de consulta (si es «verificado») y su ficha de pauta y redes (propuesta). ---- */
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
    const SOLO_HOME = ['Home (solo productos de venta libre)', 'Redes (orgánico)'];
    const AVISO_FECHA = 'Fecha comercial: confirma las fechas del año con Marketing antes de planear la pauta.';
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
        'oct-mama': fi('Octubre: información que cuida. Sin mensaje de producto hasta validar.', 'Un listón rosa y un mensaje de información, sin producto.', 'Público general; sin promoción de producto.', ['Redes (orgánico, solo información)']),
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
    const API = { PROMOCIONABLES, promocionable, norm, CONTEXTO, SUGERENCIAS, SIN_VENTAS, EXCLUIR_SKU, EXCLUIR_PATRONES, excluido, comunicacion, COMUNICACION_ETQ, temas, temaDe, OTROS_TEMA, fichaTema, homeTema, accesosMes, nombreMes, EVITAR, DONDE, sugerencias, ideasDelMes };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioContexto = API;
})(typeof window !== 'undefined' ? window : globalThis);
