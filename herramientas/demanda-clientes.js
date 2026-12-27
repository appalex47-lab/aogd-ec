// Demanda · cliente (nombre o Id) en los negados, opcional. Aquí solo se NORMALIZA el valor del archivo para que variantes de un mismo
// nombre cuenten como un cliente. El valor se manda al Worker, que lo convierte en un código irreversible con una clave secreta y
// guarda únicamente ese código: ni el nombre ni el Id se guardan, y el tablero solo muestra conteos de clientes distintos.
// Ver docs/AOGD/evolucion_integral.md.
(function (raiz, fabrica) { if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.DemandaClientes = fabrica(); })(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    // Valores que no identifican a una persona (mostrador, público en general…): juntarían a todos en un solo «cliente».
    const GENERICO = /^(0+|null|undefined|na|n\/a|n\.a\.|-+|\.+|anonimo|anonymous|mostrador|publico|publico general|publico en general|cliente publico|cliente general|cliente mostrador|venta mostrador|sin cliente|sin id|sin dato|sin nombre|no registrado|no registro|no identificado|generico|cliente generico|general|varios|no aplica|ninguno|test|prueba)$/;
    const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'el', 'da', 'di', 'van', 'von']), TITULOS = new Set(['sr', 'sra', 'srta', 'dr', 'dra', 'lic', 'ing', 'mtro', 'mtra', 'don', 'dona']);
    const sinAc = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Devuelve el valor normalizado o '' si no sirve como cliente (vacío, genérico o un nombre de una sola palabra).
    //  - Con dígitos se toma como número de cliente: minúsculas, sin acentos, espacios simples.
    //  - Si no, como nombre: sin acentos, sin títulos (sr, dra, lic…) ni «de/del/la», y con las palabras ordenadas, para que
    //    «PEREZ LOPEZ JUAN» y «Juan Pérez López» sean el mismo cliente. Un solo nombre («JUAN») no identifica a nadie.
    function normalizar(valor) {
        if (valor === null || valor === undefined) return ''; const t = String(valor).trim(); if (!t) return '';
        const base = sinAc(t).toLowerCase().replace(/\s+/g, ' ');
        if (GENERICO.test(base) || /^(.)\1{4,}$/.test(base)) return '';
        if (/\d/.test(base)) return base.slice(0, 120);
        const pal = base.replace(/[^a-z ]/g, ' ').split(' ').filter(x => x.length > 1 && !PARTICULAS.has(x) && !TITULOS.has(x));
        return pal.length >= 2 ? pal.sort().join(' ').slice(0, 120) : '';
    }
    // Estadísticas de un conjunto de filas {fecha, sucursal, sku, cliente}: por SKU, clientes distintos, los que volvieron a pedirlo en otra
    // semana (≥ 2 semanas distintas) y el máximo de veces (día y sucursal) que un solo cliente lo pidió. Es lo mismo que calcula el Worker.
    function estadisticas(filas, corte, semanas) {
        const dia = f => Math.floor((Date.parse(corte + 'T12:00:00Z') - Date.parse(f + 'T12:00:00Z')) / 864e5), m = new Map();
        filas.forEach(r => { const d = dia(r.fecha); if (d < 0 || d >= 7 * semanas) return; const o = m.get(r.sku) || { sku: r.sku, c: new Map() }, c = o.c.get(r.cliente) || { sem: new Set(), n: 0 }; c.sem.add(Math.floor(d / 7)); c.n++; o.c.set(r.cliente, c); m.set(r.sku, o); });
        return [...m.values()].map(o => { const cs = [...o.c.values()]; return { sku: o.sku, clientes: cs.length, recurrentes: cs.filter(c => c.sem.size >= 2).length, max_veces: Math.max(...cs.map(c => c.n)), veces: cs.reduce((t, c) => t + c.n, 0) }; });
    }
    return { normalizar, estadisticas };
});
