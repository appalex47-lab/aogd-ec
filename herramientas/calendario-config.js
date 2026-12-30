/* Configuración central del Calendario comercial: los PARÁMETROS COMERCIALES que Comercial puede revisar.
   Es la única fuente de estos cuatro valores: calendario-copiar.js y calendario-contexto.js los leen con valor(); nadie más los repite.

   Cuatro capas (ver docs/AOGD/calendario_maestro_2027.md):
   1. Reglas estructurales del motor: cómo se calcula (variación, mes típico, A/B/C/D, jerarquía de exposición, límites regulatorios). Viven en el código y NO se configuran.
   2. Parámetros comerciales configurables: lo que está en este archivo. Valores iniciales acordados; cambiarlos exige justificación de Comercial.
   3. Clasificaciones derivadas de los datos: A/B/C/D, P1/P2/P3, nivel de exposición. Salen de aplicar 1 y 2 a las ventas; no se escriben a mano.
   4. Decisiones que requieren validación de Comercial o Regulatorio: cada parámetro declara quién lo valida (campo valida). La comunicación al público siempre la valida Regulatorio.

   Un valor fuera de rango NO se corrige en silencio: usar() lanza un error con el nombre del parámetro, para que no se generen prioridades ni exposiciones inválidas. */
(function (root) {
    'use strict';
    const P = (def) => Object.freeze(Object.assign({ valida: 'Comercial' }, def));
    const PARAMETROS = Object.freeze({
        MESES_MIN_CON_VENTA: P({
            valor: 3, unidad: 'meses', entero: true, min: 1, max: 12,
            controla: 'Cuántos meses con venta (de los 12 previos) hacen falta para hablar de «mes típico» de un SKU. Con menos es un producto nuevo o relanzado: no hay repunte, no es A.',
            calculo: 'meses con venta > 0 dentro de la ventana de 12 meses previos < valor → sin historia suficiente (razón de repunte nula).',
            subir: 'Más SKU quedan como nuevos o relanzados (D) y menos como A: más cautela, menos recomendaciones con espacio principal.',
            bajar: 'Un SKU con uno o dos meses sueltos de venta pasa a tener «mes típico» y puede aparecer como repunte de miles de veces.',
            modulos: ['calendario-copiar.js (evidencia, clasificar, exposicion)', 'calendario-parrilla.js (etiqueta «Subió X×» y base real)', 'Calendario.html (lista y Excel)']
        }),
        CONCENTRACION_COMPRA_PUNTUAL_PCT: P({
            valor: 80, unidad: '% de lo vendido en 13 meses', entero: false, min: 50, max: 100,
            controla: 'Qué parte de las ventas de 13 meses puede reunir un solo mes antes de tratarlo como compra puntual o lanzamiento y no como demanda de temporada.',
            calculo: 'venta del mes ÷ (venta del mes + venta de los 12 meses previos) × 100 > valor, y el SKU no vendió ese mismo mes el año anterior → compra puntual: no es A.',
            subir: 'Se acepta más concentración como demanda real: entran más SKU como A (y recomendaciones con espacio principal) aunque su mes sea un golpe aislado.',
            bajar: 'Se castiga más: SKU con un mes fuerte, pero con historia, dejan de ser A y pasan a D.',
            modulos: ['calendario-copiar.js (evidencia, clasificar, exposicion)']
        }),
        CAIDA_UNIDADES_PRINCIPAL_PCT: P({
            valor: 20, unidad: '% menos unidades que el mismo mes del año anterior', entero: false, min: 1, max: 100,
            controla: 'A partir de cuánta caída en unidades un SKU deja de recibir espacio principal y baja a secundaria hasta entender la causa. Conserva su clasificación A o B.',
            calculo: 'variación de unidades contra el mismo mes del año anterior ≤ −valor %, con al menos 5 unidades el año anterior → restringe el espacio principal.',
            subir: 'Se tolera más caída antes de restringir: más SKU en caída pueden recibir espacio principal.',
            bajar: 'Se restringe antes: SKU con caídas leves pierden el espacio principal.',
            modulos: ['calendario-copiar.js (clasificar, exposicion)', 'Calendario.html (columna «Exposición recomendada y por qué»)']
        }),
        INDICE_MIN_P2: P({
            valor: 1.12, unidad: '× el mes típico de la categoría', entero: false, min: 1, max: 3,
            controla: 'Índice estacional mínimo para que un tema sin pico confirmado (un solo año, confianza baja) sea P2 «oportunidad por validar». Debajo es P3. No afecta a P1, que exige pico confirmado.',
            calculo: 'índice del mes de la categoría (venta por día ÷ promedio de todos los meses, sin el crecimiento anual) ≥ valor y sin pico confirmado → P2.',
            subir: 'Menos temas P2 (más P3): lista más corta y más segura.',
            bajar: 'Más temas P2: por debajo de 1.12× el índice se da por azar en cerca de la mitad de los meses, y con 1.00× casi todo sería P2.',
            modulos: ['calendario-contexto.js (prioridadTema)', 'calendario-parrilla.js (prioridad de cada bloque)', 'Calendario.html (chip P1/P2/P3 y justificación)']
        })
    });
    const NOMBRES = Object.freeze(Object.keys(PARAMETROS));
    const porDefecto = () => NOMBRES.reduce((o, n) => { o[n] = PARAMETROS[n].valor; return o; }, {});
    let activa = porDefecto();

    function errorDe(nombre, v) {
        const d = PARAMETROS[nombre];
        if (!d) return 'Parámetro desconocido: ' + nombre;
        if (typeof v !== 'number' || !isFinite(v)) return nombre + ' debe ser un número finito (recibió ' + String(v) + ')';
        if (d.entero && Math.floor(v) !== v) return nombre + ' debe ser un número entero (recibió ' + v + ')';
        if (v < d.min || v > d.max) return nombre + ' debe estar entre ' + d.min + ' y ' + d.max + ' (recibió ' + v + ')';
        return '';
    }
    function validar(cfg) { return Object.keys(cfg || {}).map(n => errorDe(n, cfg[n])).filter(Boolean); }
    function valor(nombre) { if (!PARAMETROS[nombre]) throw new Error('Parámetro desconocido: ' + nombre); return activa[nombre]; }
    /* Contrato de usar(cfg): SUSTITUYE la configuración activa (no acumula). Parte siempre de los valores iniciales y aplica solo los parámetros que nombra cfg;
       los que no nombra vuelven a su valor inicial. usar({}) equivale a restablecer(). Una segunda llamada no hereda nada de la primera.
       Todo o nada: si algo es inválido (parámetro desconocido, tipo o rango), no cambia nada. cfg debe ser un objeto: null, un arreglo o un valor simple se rechazan en lugar de restablecer en silencio.
       Solo para pruebas o una revisión de Comercial; los tableros no la llaman. Devuelve una copia de lo activo. */
    function usar(cfg) { if (cfg === null || cfg === undefined || typeof cfg !== 'object' || Array.isArray(cfg)) throw new Error('usar() espera un objeto { PARAMETRO: valor } (recibió ' + (Array.isArray(cfg) ? 'un arreglo' : String(cfg)) + '); para volver a los valores iniciales usa restablecer()'); const e = validar(cfg); if (e.length) throw new Error(e.join('; ')); activa = Object.assign(porDefecto(), cfg); return Object.assign({}, activa); }
    function restablecer() { activa = porDefecto(); return Object.assign({}, activa); }
    const actual = () => Object.assign({}, activa);

    const API = { VERSION: 1, PARAMETROS, NOMBRES, valor, usar, restablecer, porDefecto, actual, validar };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioConfig = API;
})(typeof window !== 'undefined' ? window : globalThis);
