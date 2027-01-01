/* Parrilla del Home del Calendario comercial («¿Qué promocionamos en…?»): arma, para un mes, qué va en cada espacio del Home de la tienda en línea.
   Reglas de negocio (se revisan sobre lo que se dibuja, en cada mes):
     1. 80/20: arriba (hero slides 1 y 2 y primer carrusel) solo base real: lo más vendido del mes o lo que crece 1.7× o más contra un mes típico.
        En medio y abajo van las apuestas de temporada y el cross-selling.
     2. Regulatorio: nada «solo oferta» ni de prescripción en hero, banner doble ni carruseles. Todo eso se agrupa en una bandeja y se canaliza solo al banner de cierre.
     3. «Por agregar al catálogo»: lo que no tuvo ventas en 13 meses no se dibuja; va aparte para Compras.
     4. Lenguaje sanitario seguro: sin «cura», «control», «remedio», «previene» ni «garantiza» en los textos.
   Enero trae textos y SKU curados (los de Comercial) con las cifras vivas del Calendario. Cualquier otro mes sale como BORRADOR automático (productos y cifras
   por regla; títulos tomados de los temas del mes) y queda marcado «Revisar texto». No inventa precios ni imágenes. */
(function (root) {
    'use strict';
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim();
    const UMBRAL_BASE = 1.7, TOP_BASE = 10;
    const PROHIBIDAS = /\b(cura|curar|curacion|control|controla|controlar|remedio|remedios|previene|prevenir|garantiza\w*|garantizad[oa]s?)\b/;
    const dicePro = t => PROHIBIDAS.test(norm(t).replace('curacion y cuidado', ''));   // «Curación y Cuidado» es el nombre de una categoría de acceso, no una promesa
    const P = (sku, nombre, cat, eti) => ({ sku, nombre, cat, eti: eti || '' });
    const CIERRE = { titulo: '¿Buscas un tratamiento de alta especialidad o receta médica?', sub: 'Surtimos recetas de endocrinología, oncología, reumatología y alta especialidad con entrega nacional.', ins: ['Envíos en Red Fría', 'Asistencia Farmacéutica por WhatsApp'] };
    const ACCESOS = ['Nutrición Clínica', 'Monitoreo en Casa', 'Invierno OTC', 'Vitaminas y Suplementos', 'Piel de Invierno', 'Curación y Cuidado'];

    /* Enero: textos y SKU de Comercial. Las cifras (venta, unidades, mes típico) se leen en vivo del Calendario. */
    const CURADA = { 1: {
        hero: [
            { zona: 'base', titulo: 'Tu nutrición especializada hasta la puerta de tu casa', sub: 'Suplementación clínica con disponibilidad inmediata y entrega segura.', cta: 'Ver productos', why: 'Motor de venta real: lo más vendido de enero en Vitaminas y Nutrición.',
              skus: [P('7501052716022', 'Supportan Capuchino 200 ml', 'Nutrición clínica'), P('7501052716008', 'Supportan Frutas Tropicales 200 ml', 'Nutrición clínica'), P('4051895028019', 'Fresubin HPC Frutos del Bosque 200 ml', 'Nutrición clínica'), P('4051895028392', 'Survimed OPD Vainilla 200 ml', 'Nutrición clínica'), P('612197151009', 'Abintra Naranja 27 g', 'Nutrición clínica')] },
            { zona: 'base', titulo: 'Empieza el año con el monitoreo de tu salud al día', sub: 'Equipos y sensores confiables para seguimiento en casa.', cta: 'Explorar monitoreo', why: 'Sustituto de venta libre para Endocrinología (sube 1.33× pero es de prescripción): el monitoreo de glucosa y presión comparte la intención de chequeo de inicio de año.',
              skus: [P('5021791000432', 'FreeStyle Libre Sensor para glucosa', 'Monitoreo'), P('5021791002894', 'FreeStyle Libre 2 Plus', 'Monitoreo'), P('4015630082988', 'Accu-Chek Active Sistema', 'Monitoreo'), P('4015672113985', 'Omron Monitor de presión M2+', 'Monitoreo')] },
            { zona: 'estacional', titulo: 'Bienestar y cuidado diario para los días fríos', sub: 'Apoyo nutricional, hidratación de la piel y alivio respiratorio de venta libre.', cta: 'Ver selección', why: 'Apuesta estacional OTC: el invierno sigue activo en enero y se anclan productos con ventas probadas.',
              skus: [P('7501080912076', 'Sterimar Nasal 100 ml', 'Respiratorios'), P('7501008499023', 'Redoxon AOX', 'Vitaminas'), P('3337875597388', 'CeraVe Crema Hidratante 454 g', 'Dermocosméticos'), P('7501065008398', 'Theraflu EX Verde', 'Respiratorios')] }],
        car: [
            { folio: '03', zona: 'base', titulo: 'Los más buscados de enero', why: 'Base de ingresos asegurada: Top 10 real del mes o crecimiento firme.',
              items: [P('7501052716022', 'SUPPORTAN CAPUCHINO BOT 200 ML', 'Nutrición clínica'), P('7501052716008', 'SUPPORTAN FRUTAS TROPICALES BOT 200 ML', 'Nutrición clínica'), P('4051895028019', 'FRESUBIN HPC LIQ FRUTOS DEL BOSQUE FCO C/ 200 ml', 'Nutrición clínica'), P('5021791000432', 'FREESTYLE LIBRE SENSOR PARA GLUCOSA', 'Monitoreo'), P('4051895028392', 'SURVIMED OPD S/FIBRA LIQ BOT C/200 mL VAINILLA', 'Nutrición clínica'), P('612197151009', 'ABINTRA SABOR NARANJA POLVO 27 g C/1', 'Nutrición clínica'), P('4015630082988', 'ACCU-CHEK ACTIVE SISTEMA CAJ C/1', 'Monitoreo'), P('5000223415570', 'ALLEVYN ADHESIVE 7.5CM PZA C/1', 'Curación', 'Demanda firme')] },
            { folio: '04', zona: 'estacional', titulo: 'Bienestar y defensas para el regreso a la rutina', why: 'Prueba estacional: Vitaminas vende por debajo de un mes típico. Se ancla con los productos que ya mostraron pico en enero.', indice: 'Vitaminas 0.81×',
              items: [P('7501008499177', 'ELEVIT 2-OMEGAS CAP28', 'Vitaminas', 'Subió 1.8×'), P('0756058842375', 'MOKBIO 30 BILLONES UFC CAP CAJ C/30', 'Vitaminas', 'Subió 1.8×'), P('7501008499023', 'REDOXON AOX NARANJA S AZUC CAJ TAB C/10', 'Vitaminas'), P('7501008497074', 'BEROCCA 590.16/125/100MG COM CAJ C/30', 'Vitaminas'), P('7501065004000', 'CENTRUM GENDER 50+ MUJER TAB C/60', 'Vitaminas'), P('7501123001231', 'BEDOYECTA + G 40MG TAB CAJ C/30', 'Vitaminas'), P('7508304413289', 'D3 ONEDROP GOT FRASCO C/3 ml', 'Vitaminas'), P('7501033954061', 'ENSURE BOTTLE LIQ BOT C/237ML CHOCOLATE', 'Nutrición')] }],
        dos: [
            { titulo: 'Respira mejor este invierno', sub: 'Alivio de síntomas respiratorios y soluciones de agua de mar OTC.', cta: 'Ver selección', why: 'Prueba de elasticidad en respiratorios de venta libre durante la temporada de influenza.',
              skus: [P('7501080912076', 'Sterimar 100 ml', 'Respiratorios'), P('7501080912274', 'Sterimar Bebé', 'Respiratorios'), P('7506200700120', 'Nasus + Ácido Hialurónico', 'Respiratorios'), P('7501065008398', 'Theraflu EX', 'Respiratorios'), P('7502276040368', 'Desenfriol D', 'Respiratorios'), P('7501037907117', 'Bisolvon AD', 'Respiratorios'), P('7501008485408', 'Tabcin 500', 'Respiratorios'), P('7501088507175', 'Zyrtec 10 mg', 'Alergología'), P('7502276040528', 'Clarityne Jarabe', 'Alergología')] },
            { titulo: 'Hidrata y protege tu piel del frío', sub: 'Reparación de barrera cutánea y fotoprotección diaria.', cta: 'Ver selección', why: 'Prueba estacional: Dermocosméticos vende por debajo de un mes típico; la radiación UV sigue en invierno.', indice: 'Dermocosméticos 0.54×',
              skus: [P('3337875597388', 'CeraVe Crema 454 g', 'Dermocosméticos'), P('3466320012838', 'Cetaphil Crema 453 g', 'Dermocosméticos'), P('3337875816809', 'Cicaplast Baume B5', 'Dermocosméticos'), P('8429420251632', 'ISDIN Ureadin Shower Gel', 'Dermocosméticos'), P('8429420292901', 'ISDIN Reparador Labial', 'Dermocosméticos'), P('83078003630', 'Carmex Classic', 'Cuidado oral'), P('3282770149494', 'Avène Bloqueador FPS 50', 'Dermocosméticos'), P('4005900140906', 'Eucerin Oil Control FPS 50', 'Dermocosméticos')] }],
        car2: [
            { folio: '06', zona: 'cross', titulo: 'Cuidado de la piel y cabello en invierno', why: 'Cross-selling con la banda de piel. Lambdapil sube 2.0×.',
              items: [P('8429420083585', 'LAMBDAPIL SPRAY 125 ML', 'Cabello', 'Subió 2.0×'), P('3337875597388', 'CERAVE CREMA 454 g', 'Dermocosméticos'), P('3466320012838', 'CETAPHIL CREMA 453 g', 'Dermocosméticos'), P('3337875816809', 'CICAPLAST BAUME B5', 'Dermocosméticos'), P('7891010882983', 'NEUTROGENA HYDRO BOOST', 'Dermocosméticos'), P('3282770149494', 'AVÈNE BLOQUEADOR FPS 50', 'Dermocosméticos'), P('8429420292901', 'ISDIN REPARADOR LABIAL', 'Dermocosméticos'), P('7501054500254', 'NIVEA CREMA 500 g', 'Cuidado personal')] },
            { folio: '07', zona: 'cross', titulo: 'Botiquín de hogar, digestivo e hidratación', why: 'Cross-selling de básicos del hogar. Gastroenterología vende por debajo de un mes típico: se prueba con antiácidos y rehidratación de venta libre. La bolsa de ileostomía sube 2.3×.', indice: 'Gastroenterología 0.84×',
              items: [P('7501165006430', 'MELOX NOCHE 360 ML', 'Digestivo'), P('20800753050', 'PEPTO-BISMOL 236 ML', 'Digestivo'), P('7501095452147', 'TEMPRA 500 mg', 'Analgésicos'), P('7501065075963', 'ADVIL 200 mg', 'Analgésicos'), P('7501008497340', 'FLANAX 550 mg', 'Analgésicos'), P('7501125174797', 'ELECTROLIT MORA AZUL', 'Hidratación'), P('7501033956775', 'PEDIALYTE SR 60 UVA', 'Hidratación'), P('7506501400118', 'BOLSA ILEOSTOMÍA ACTIVE LIFE', 'Curación', 'Subió 2.3×')] }],
        excl: {
            'Endocrinología': [['7501082243727', 'Mounjaro'], ['7501082243710', 'Mounjaro'], ['7501082243734', 'Mounjaro'], ['7501082243741', 'Mounjaro'], ['7503007822987', 'Wegovy'], ['7503007822963', 'Wegovy'], ['7503007822970', 'Wegovy'], ['7503007822956', 'Wegovy'], ['7503007822864', 'Ozempic'], ['7503007822857', 'Ozempic']],
            'Top ventas y picos Rx': [['7501109930555', 'Erleada'], ['7501493802254', 'Finatak'], ['8436024617450', 'Hidroferol'], ['7501124184995', 'Bacmune'], ['7501072350305', 'Clexane'], ['8904091146772', 'Ryaltris'], ['7502209290808', 'Palexia Retard'], ['7502209291379', 'Versatis']] },
        espec: ['Oncología', 'Reumatología', 'Neurología', 'Urología', 'Cardiología', 'Infectología', 'Inmunología', 'Dermatología Rx', 'Gastroenterología Rx', 'Neumología', 'Ginecología', 'Vacunas', 'Oftalmología'],
        agregar: { Respiratorios: ['Ambroxol', 'Guaifenesina', 'Dextrometorfano', 'N-acetilcisteína', 'Vicks', 'Mucosolvan', 'Strepsils'], Vitaminas: ['Vitamina D3 OTC', 'Zinc', 'Magnesio', 'Melatonina', 'Cebión', 'Supradyn'], Gastro: ['Hidróxido de aluminio y magnesio', 'Carbonato de calcio', 'Subsalicilato de bismuto', 'Probióticos OTC', 'Sales de rehidratación oral', 'Gelusil', 'Gaviscon'], Otros: ['Desloratadina', 'Crema de manos', 'OneTouch'] }
    } };

    /* Borrador automático para un mes sin textos curados. ctx = { ev: Map sku→evidencia, temas, tipoDe(sku, producto, categoria), indice(categoria)→número|null, ausentes: [{categoria, nombre}] } */
    function borrador(mm, ctx) {
        const rows = [...ctx.ev.values()].filter(x => x.venta > 0 && ctx.tipoDe(x.sku, x.producto, x.categoria) === 'banner');
        const mk = (x, eti) => P(x.sku, x.producto, x.categoria, eti || (x.razon !== null && x.razon >= UMBRAL_BASE ? 'Subió ' + x.razon.toFixed(1) + '×' : ''));
        const porVenta = rows.slice().sort((a, b) => b.venta - a.venta), top = new Set(porVenta.slice(0, TOP_BASE).map(x => x.sku));
        const base = porVenta.filter(x => top.has(x.sku) || (x.razon !== null && x.razon >= UMBRAL_BASE));
        const usados = new Set(); const tomar = (arr, n) => { const o = []; for (const x of arr) { if (o.length >= n) break; if (!usados.has(x.sku)) { o.push(x); usados.add(x.sku); } } return o; };
        const temas = ctx.temas.filter(t => t.canal !== 'validar'), idx = c => ctx.indice(c);
        const catsEst = new Set(); temas.forEach(t => t.categorias.forEach(c => { const v = idx(c); if (v !== null && v < 1) catsEst.add(norm(c)); }));
        const estac = rows.filter(x => catsEst.has(norm(x.categoria))).sort((a, b) => ((b.razon || 0) - (a.razon || 0)) || (b.venta - a.venta));
        const medicion = base.filter(x => /medicion/.test(norm(x.categoria)));
        const sinTema = t => ({ titulo: t.titulo, sub: String(t.texto).split('. ')[0].replace(/\.$/, '') + '.', cta: 'Ver selección', revisar: true });
        const CXc = ctx.CX, hm = (t, k) => { const h = t && t.id && CXc && CXc.homeTema ? CXc.homeTema(t.id) : null; return h && h[k] ? h[k] : null; };   // texto propuesto del tema, si existe
        const conTexto = (t, k) => { const h = hm(t, k); return h ? { titulo: h.titulo || h, sub: h.sub || '', cta: h.cta || 'Ver selección' } : sinTema(t); };
        const mesTxt = CXc && CXc.nombreMes ? CXc.nombreMes(mm) : 'mes';
        const grupoTema = t => rows.filter(x => t.categorias.some(c => norm(c) === norm(x.categoria))).sort((a, b) => b.venta - a.venta);
        const T = [temas[0], temas[1], temas[2], temas[3]].map(t => t || { titulo: 'Selección del mes', texto: 'Productos de venta libre con ventas en el mes.', categorias: [] });
        const h1 = tomar(base, 5), h2 = tomar(medicion.length >= 2 ? medicion : base, 4), h3 = tomar(estac.length ? estac : porVenta, 4);
        usados.clear();   // el hero puede repetir lo más vendido de los carruseles; entre carruseles y banners no se repite ningún SKU
        const c1 = tomar(base, 8), c2 = tomar(estac, 8);
        const dA = tomar(grupoTema(T[0]), 9), dB = tomar(grupoTema(T[1]), 8), c3 = tomar(grupoTema(T[2]).concat(porVenta), 8), c4 = tomar(grupoTema(T[3]).concat(porVenta), 8);
        return { hero: [Object.assign({ titulo: 'Lo más buscado de ' + mesTxt, sub: 'Los productos de venta libre que más se venden.', cta: 'Ver productos' }, { zona: 'base', why: 'Lo más vendido del mes (borrador).', skus: h1.map(x => mk(x)) }),
                        Object.assign({ titulo: 'Monitoreo en casa', sub: 'Equipos para seguimiento en casa.', cta: 'Explorar monitoreo' }, { zona: 'base', why: 'Monitoreo de venta libre con ventas en el mes (borrador).', skus: h2.map(x => mk(x)) }),
                        Object.assign(conTexto(T[0], 'hero'), { zona: 'estacional', why: 'Apuesta de temporada (borrador): categorías que venden por debajo de un mes típico, con productos que ya subieron.', skus: h3.map(x => mk(x)) })],
            car: [{ folio: '03', zona: 'base', titulo: 'Los más buscados de ' + mesTxt, why: 'Base de ingresos: Top 10 real o crecimiento de 1.7× o más (borrador).', items: c1.map(x => mk(x)) },
                  { folio: '04', zona: 'estacional', titulo: hm(T[0], 'carrusel') || T[0].titulo, why: 'Prueba estacional (borrador).', items: c2.map(x => mk(x)), revisar: !hm(T[0], 'carrusel') }],
            dos: [Object.assign(conTexto(T[0], 'banner'), { why: 'Prueba estacional (borrador).', skus: dA.map(x => mk(x)) }), Object.assign(conTexto(T[1], 'banner'), { why: 'Prueba estacional (borrador).', skus: dB.map(x => mk(x)) })],
            car2: [{ folio: '06', zona: 'cross', titulo: hm(T[2], 'carrusel') || T[2].titulo, why: 'Cross-selling (borrador).', items: c3.map(x => mk(x)), revisar: !hm(T[2], 'carrusel') }, { folio: '07', zona: 'cross', titulo: hm(T[3], 'carrusel') || T[3].titulo, why: 'Cross-selling (borrador).', items: c4.map(x => mk(x)), revisar: !hm(T[3], 'carrusel') }],
            accesos: (CXc && CXc.accesosMes && CXc.accesosMes(mm)) || ACCESOS.slice(0, 6), borrador: true };
    }

    /* Bandejas: lo «solo oferta» con ventas en el mes (por categoría) y lo que no se vende desde hace 13 meses (por agregar al catálogo). */
    function bandejas(ctx, curada) {
        const solo = {}; [...ctx.ev.values()].filter(x => ctx.tipoDe(x.sku, x.producto, x.categoria) === 'oferta' && x.venta > 0).sort((a, b) => b.venta - a.venta).forEach(x => { (solo[x.categoria] = solo[x.categoria] || []).push([x.sku, x.producto]); });
        const agregar = {}; (ctx.ausentes || []).forEach(a => { (agregar[a.categoria] = agregar[a.categoria] || []).push(a.nombre); });
        return curada ? { excl: curada.excl, espec: curada.espec, agregar: curada.agregar, vivas: solo } : { excl: solo, espec: [], agregar, vivas: solo };
    }

    /* Ficha de activación comercial onsite (E-commerce y App) de cada bloque del Home: qué comunicar (propuesta) y por qué (temporada, tendencia y lo que ya se vende). ctx: { temas, ref, ev, indice, CP, CX } */
    const TEMAS_ENERO = { hero: [null, 'ene-casa', 'ene-resp'], car: [null, 'ene-def'], dos: ['ene-resp', 'ene-piel'], car2: ['ene-piel', 'ene-dig'] };
    function ficha(b, ctx) {
        const { CP, CX } = ctx, items = b.items || b.skus || [], t = b.tema ? ctx.temas.find(x => x.id === b.tema) : null, ft = b.tema ? CX.fichaTema(b.tema) : null, base = b.zona === 'base', falta = [];
        const mes = CP.mesEtq(ctx.ref).split(' ')[0], cats = {}; items.forEach(x => { cats[x.cat] = (cats[x.cat] || 0) + 1; });
        const cat = Object.keys(cats).sort((p, q) => cats[q] - cats[p])[0];
        const top = items.map(x => ({ x, e: CP.evPorSku(ctx.ev, x.sku) })).filter(o => o.e && o.e.venta > 0).sort((p, q) => q.e.venta - p.e.venta).slice(0, 3), cifras = top.map(o => CP.lineaVenta(o.e, ctx.ref, o.x.nombre));
        // informativo: productos del bloque cuyo crecimiento se apoya en una base histórica reducida (no cambia prioridad, exposición ni cifras)
        const confianza = top.filter(o => CP.confianzaDe(o.e).baja).map(o => o.x.nombre + ': ' + CP.confianzaDe(o.e).texto);
        // prioridad contextual: la del bloque (arriba) y la de cada producto (la de su tema, como en la lista); pueden ser distintas
        const prioridadesProductos = top.map(o => ({ sku: o.x.sku, nombre: o.x.nombre, prioridad: CX.prioridadFila(CX.temaDeCategoria(ctx.temas, o.x.cat), ctx.celda || ctx.indice).p }));
        if (!base && !ft) falta.push('Falta registrar la temporada de este mes');
        const certeza = t ? ({ verificado: 'Verificado', general: 'Criterio general del sector, sin fuente puntual', hipotesis: 'Hipótesis por comprobar' }[t.certeza] || '') : '';
        const prio = CX.prioridadBloque(!!base, t, ctx.celda || ctx.indice);
        const fe = t && CX.fechaTema ? CX.fechaTema(t) : null, mmN = +String(ctx.ref).slice(5, 7), principal = /principal/i.test(b.modulo || '');
        if (principal && !base && prio.p !== 'P1') falta.push('Espacio principal sin pico confirmado (tema ' + prio.p + '): valida con Comercial o baja el bloque a carrusel');
        const exposicionPorQue = base ? 'Evidencia de demanda comprobada (base real: Top 10 del mes o crecimiento firme).' : b.zona === 'cross' ? 'Venta cruzada con la categoría del tema; no es una apuesta principal.' : 'Apuesta de temporada con prioridad ' + prio.p + ': ' + prio.why;
        return { titulo: b.titulo, falta, propuesta: true, canal: 'E-commerce y App', categoria: cat || 'Varias', modulo: b.modulo || 'Home', exposicionPorQue, periodo: (CX.nombreMes ? CX.nombreMes(mmN) : '') + ' de 2027', restricciones: (t && t.canal === 'validar' ? 'Tema marcado «validar con Regulatorio»: solo información, sin promoción. ' : '') + 'Solo productos de venta libre según la regla interna (no es clasificación sanitaria); sin promesas terapéuticas.', estatusReg: 'Pendiente de revisión: esta ficha no autoriza ningún texto ni producto', responsable: 'Regulatorio (texto y elegibilidad) · Comercial (selección de productos)', prioridad: prio.p, prioridadWhy: prio.why, etiquetaPrioridad: CX.PRIORIDAD_ETIQUETA.bloque, prioridadesProductos,
            objetivo: base ? 'Defender demanda existente' : t ? CX.objetivoTema(t) : 'Facilitar descubrimiento', fecha: fe ? CX.FECHA_CERT[fe.cert] + ': ' + fe.fecha2027 : 'Sin fecha puntual',
            nota: CX.NOTA_CAUSA, indicadores: CX.INDICADORES.map(i => i.n + ' (' + i.estado + ')'),
            mensaje: base ? 'Lo que más piden tus clientes este mes.' : ft ? ft.mensaje : 'Falta registrar el tema del mes.',
            imagen: base ? 'Los productos de mayor venta, limpios y al frente.' : ft ? ft.imagen : 'Falta registrar el tema del mes.',
            aQuien: base ? 'Clientes que ya compran estos productos y quienes los buscan.' : ft ? ft.aQuien : 'Falta registrar el tema del mes.',
            donde: base || !ft ? CX.DONDE : ft.donde, productos: items.map(x => x.nombre), evitar: CX.EVITAR,
            porque: { temporada: base ? 'No depende de la temporada: es la base de ingresos del año.' : t ? t.texto + ' (' + certeza + (t.fuente ? '. Fuente: ' + t.fuente.texto + ', consultada el ' + t.fuente.consultada : '') + '.)' : 'Falta registrar la temporada de este mes.',
                tendencia: base ? 'Base de ingresos: lo de mayor venta del mes.' : cat ? CP.tendenciaCat(cat, ctx.indice(cat)) : 'Sin lectura de tendencia.', mes, cifras: cifras.length ? cifras : ['Sin cifras de estos productos en el Calendario.'], confianza } };
    }
    function fichaTexto(f) {
        return [`FICHA DE ACTIVACIÓN COMERCIAL ONSITE (E-commerce y App): ${f.titulo}`, '', `- Canal: ${f.canal}`, `- Periodo: ${f.periodo}`, `- Exposición recomendada: ${f.modulo}. ${f.exposicionPorQue}`, `- Categoría: ${f.categoria}`, `- Objetivo comercial: ${f.objetivo}`, `- Prioridad: ${f.prioridad}. ${f.prioridadWhy}`, `- Fecha: ${f.fecha}`, '', 'MENSAJE COMERCIAL SUGERIDO (propuesta; valida con Comercial y Regulatorio)', `- Mensaje central: ${f.mensaje}`, `- Imagen sugerida: ${f.imagen}`, `- A quién: ${f.aQuien}`, `- Módulos del sitio y la App: ${f.donde.join(' · ')}`, `- Lenguaje a cuidar: ${f.evitar}`, `- Restricciones regulatorias: ${f.restricciones}`, `- Estatus: ${f.estatusReg}`, `- Responsable de validación: ${f.responsable}`, '', 'PRODUCTOS SUGERIDOS', f.productos.map(n => '- ' + n).join('\n'), '', 'JUSTIFICACIÓN HISTÓRICA', `- Temporada: ${f.porque.temporada}`, `- Tendencia: ${f.porque.tendencia}`, `- Lo que ya se vende en ${f.porque.mes}:`, f.porque.cifras.map(l => '  · ' + l).join('\n')].concat(f.porque.confianza && f.porque.confianza.length ? f.porque.confianza.map(l => '  · ' + l) : []).concat(['', 'INDICADORES DE SEGUIMIENTO', f.indicadores.map(l => '- ' + l).join('\n'), '- ' + f.nota]).concat(f.falta.length ? ['', 'FALTA: ' + f.falta.join('; ')] : []).join('\n');
    }
    function armar(mm, ctx) {
        const c = CURADA[mm], b = c ? { hero: c.hero, car: c.car, dos: c.dos, car2: c.car2, accesos: ACCESOS, borrador: false } : borrador(mm, ctx);
        const ids = c ? TEMAS_ENERO : { hero: [null, null, (ctx.temas[0] || {}).id], car: [null, (ctx.temas[0] || {}).id], dos: [(ctx.temas[0] || {}).id, (ctx.temas[1] || {}).id], car2: [(ctx.temas[2] || {}).id, (ctx.temas[3] || {}).id] };
        const MOD = { hero: 'Exposición principal: Hero banner', car: 'Exposición secundaria: carrusel', dos: 'Exposición secundaria: banner doble 50/50', car2: 'Exposición táctica: carrusel de venta cruzada' };
        ['hero', 'car', 'dos', 'car2'].forEach(k => b[k].forEach((x, i) => { x.tema = ids[k][i] || null; x.modulo = k === 'hero' && i > 0 ? 'Exposición principal: Hero banner (slide ' + (i + 1) + ')' : MOD[k]; }));
        return Object.assign(b, { cierre: CIERRE, bandejas: bandejas(ctx, c) });
    }

    function skusDelHome(p) { return [].concat(...p.hero.map(s => s.skus), ...p.car.map(c => c.items), ...p.dos.map(d => d.skus), ...p.car2.map(c => c.items)); }
    function textosDelHome(p) { return [].concat(...p.hero.map(s => [s.titulo, s.sub, s.cta]), ...p.dos.map(d => [d.titulo, d.sub, d.cta]), p.car.map(c => c.titulo), p.car2.map(c => c.titulo), [p.cierre.titulo, p.cierre.sub], p.cierre.ins, p.accesos); }

    /* Revisión de las reglas sobre lo que se dibuja. ctx.tipoDe y ctx.unidades (Map sku→venta 13 meses opcional) */
    function reglas(p, ctx) {
        const R = [], sk = skusDelHome(p), rx = new Set(), clave = ctx.CX.claveSku, evPorClave = new Map([...ctx.ev.values()].map(e => [clave(e.sku), e])); Object.values(p.bandejas.excl).forEach(l => l.forEach(x => rx.add(ctx.CX.claveSku(x[0]))));
        const esOferta = x => { const e = ctx.ev.get(x.sku) || evPorClave.get(clave(x.sku)); return rx.has(clave(x.sku)) || !!ctx.CX.excluido(x.sku, x.nombre) || (e ? ctx.tipoDe(e.sku, e.producto, e.categoria) === 'oferta' : false); };   // el rótulo de categoría del texto curado no es la categoría de los datos: solo se juzga lo que está en los datos
        const choques = [...new Set(sk.filter(esOferta).map(x => x.sku))];
        R.push({ ok: !choques.length, texto: 'Ningún producto «solo oferta» ni de prescripción en el hero, el banner doble ni los carruseles' + (choques.length ? ': ' + choques.join(', ') : '') });
        const alto = p.hero.slice(0, 2).every(s => s.zona === 'base') && p.car[0].zona === 'base';
        R.push({ ok: alto, texto: 'Zona alta (slides 1 y 2 y primer carrusel): solo base real; las apuestas de temporada van desde el slide 3 y el segundo carrusel' });
        const malos = textosDelHome(p).filter(dicePro);
        R.push({ ok: !malos.length, texto: 'Lenguaje sanitario: sin «cura», «control», «remedio», «previene» ni «garantiza» en los textos' + (malos.length ? ': ' + malos.join(' | ') : '') });
        const agr = new Set(); Object.values(p.bandejas.agregar).forEach(l => l.forEach(n => agr.add(norm(n)))); const nom = sk.map(x => norm(x.nombre));
        const dup = [...agr].filter(n => n.length > 4 && nom.some(m => m.includes(n)));
        R.push({ ok: !dup.length, texto: 'Los productos «por agregar» (sin ventas en 13 meses) no aparecen en la parrilla' + (dup.length ? ': ' + dup.join(', ') : '') });
        return R;
    }
    const API = { armar, reglas, ficha, fichaTexto, dicePro, PROHIBIDAS, CURADA, UMBRAL_BASE, TOP_BASE, skusDelHome, textosDelHome };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioParrilla = API;
})(typeof window !== 'undefined' ? window : globalThis);
