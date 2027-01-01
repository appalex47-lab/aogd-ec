/* Clave de SKU del Calendario: UNA sola función para unificar historiales (evidencia, temporada, vendibles, unión de filas, categoría por SKU)
   y para comparar contra la lista de exclusión regulatoria. El código original se conserva siempre para mostrarlo y exportarlo.
   Formatos EQUIVALENTES sin pérdida (se unifican): espacios en los extremos, comillas simétricas que envuelven el código (" ", ' ', “ ”, ‘ ’),
   sufijo decimal nulo («.0», «.00»…: números que llegan como decimal desde una hoja de cálculo) y ceros iniciales.
   Formatos AMBIGUOS (NO se interpretan como otro SKU; la clave es el texto recortado, tal cual): notación científica, signo inicial, decimales
   distintos de cero, comillas sueltas o desparejadas y números de JavaScript que ya perdieron dígitos (fuera del rango entero seguro).
   Nunca se convierte el código a número: se pierden ceros iniciales y dígitos. Los formatos reales de origen deben confirmarse con Regulatorio
   y con el responsable del origen de datos (docs/AOGD/calendario_maestro_2027.md, «Pendientes y limitaciones documentadas»). */
(function (root) {
    'use strict';
    const PARES = [['"', '"'], ["'", "'"], ['\u201C', '\u201D'], ['\u2018', '\u2019']];
    const COMILLAS = /["'\u201C\u201D\u2018\u2019]/, CIENTIFICA = /^[+-]?\d*\.?\d+[eE][+-]?\d+$/, SIGNO = /^[+-][\d.]/, DECIMAL = /^\d*\.\d*[1-9]\d*$|^\d+\.$/;
    /* → { original, clave, estado: 'vacio' | 'exacto' | 'equivalente' | 'ambiguo', motivo } */
    function formatoSku(sku) {
        const original = sku === null || sku === undefined ? '' : sku, txt = String(original).trim();
        if (txt === '') return { original, clave: '', estado: 'vacio', motivo: 'sin código' };
        const amb = motivo => ({ original, clave: txt, estado: 'ambiguo', motivo });
        if (typeof original === 'number' && !Number.isSafeInteger(original)) return amb('número que JavaScript no puede guardar entero: pudo perder dígitos o ceros iniciales');
        let s = txt; const par = PARES.find(([a, b]) => s.length >= 2 && s[0] === a && s[s.length - 1] === b);
        if (par) s = s.slice(1, -1).trim();
        if (s === '') return { original, clave: '', estado: 'vacio', motivo: 'sin código entre comillas' };
        if (COMILLAS.test(s)) return amb('comillas sueltas o desparejadas');
        if (CIENTIFICA.test(s)) return amb('notación científica: no se sabe qué dígitos se perdieron');
        if (SIGNO.test(s)) return amb('signo inicial');
        if (DECIMAL.test(s)) return amb('decimal distinto de cero');
        const clave = s.replace(/\.0+$/, '').replace(/^0+(?=.)/, '');
        return { original, clave, estado: clave === txt ? 'exacto' : 'equivalente', motivo: clave === txt ? '' : 'mismo código con formato distinto' };
    }
    const claveSku = sku => formatoSku(sku).clave;
    const esAmbiguo = sku => formatoSku(sku).estado === 'ambiguo';
    const API = { claveSku, formatoSku, esAmbiguo };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioSku = API;
})(typeof window !== 'undefined' ? window : globalThis);
