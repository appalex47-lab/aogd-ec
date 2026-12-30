/* Clave de SKU del Calendario: UNA sola función para unificar historiales y para comparar contra la lista de exclusión regulatoria.
   Normaliza: espacios en los extremos, sufijo «.0» (números que llegan como decimal) y ceros iniciales. El código original se conserva para mostrarlo.
   No normaliza formatos especiales (notación científica, «.00», comillas o signos): ver «Limitaciones» en docs/AOGD/calendario_maestro_2027.md. */
(function (root) {
    'use strict';
    const claveSku = sku => String(sku === null || sku === undefined ? '' : sku).trim().replace(/\.0$/, '').replace(/^0+(?=.)/, '');
    const API = { claveSku };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioSku = API;
})(typeof window !== 'undefined' ? window : globalThis);
