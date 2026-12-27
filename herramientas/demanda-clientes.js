// Demanda · Id de cliente en los negados (opcional). Solo se guarda un código irreversible del Id, nunca el Id: se calcula en el
// navegador al cargar el archivo (SHA-256 con un prefijo fijo, 16 caracteres) y el tablero solo muestra conteos de clientes distintos.
// El código no se muestra, no se exporta y no entra en los respaldos. Ver docs/AOGD/evolucion_integral.md.
(function (raiz, fabrica) { if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.DemandaClientes = fabrica(); })(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    // SHA-256 síncrono (FIPS 180-4). Se usa en vez de crypto.subtle para no volver asíncrono el análisis del archivo.
    const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
    function utf8(s) { const o = []; for (let i = 0; i < s.length; i++) { let c = s.charCodeAt(i); if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { const d = s.charCodeAt(i + 1); if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; } } if (c < 0x80) o.push(c); else if (c < 0x800) o.push(0xc0 | c >> 6, 0x80 | c & 63); else if (c < 0x10000) o.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63); else o.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63); } return o; }
    function sha256(texto) {
        const b = utf8(String(texto)), n = b.length, h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
        b.push(0x80); while (b.length % 64 !== 56) b.push(0); const bits = n * 8; for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (bits >>> (i * 8)) & 255);
        const w = new Uint32Array(64), rr = (x, k) => (x >>> k) | (x << (32 - k));
        for (let o = 0; o < b.length; o += 64) {
            for (let i = 0; i < 16; i++) w[i] = (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3];
            for (let i = 16; i < 64; i++) { const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
            let [a, bb, c, d, e, f, g, hh] = h;
            for (let i = 0; i < 64; i++) { const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + K[i] + w[i]) | 0, S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & bb) ^ (a & c) ^ (bb & c), t2 = (S0 + mj) | 0; hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0; }
            h[0] += a; h[1] += bb; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
        }
        return [...h].map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
    }
    // Ids que no identifican a una persona (mostrador, público en general…): juntarían a todos en un solo «cliente».
    const GENERICO = /^(0+|null|undefined|na|n\/a|n\.a\.|-+|\.+|anonimo|anonymous|mostrador|publico|publico general|publico en general|sin cliente|sin id|sin dato|generico|cliente generico|general|varios|no aplica|ninguno|test|prueba)$/;
    const sinAc = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Devuelve el código (16 caracteres) o '' si el Id está vacío o es genérico.
    function codigo(id) {
        if (id === null || id === undefined) return ''; const t = String(id).trim(); if (!t) return '';
        const n = sinAc(t).toLowerCase().replace(/\s+/g, ' '); if (GENERICO.test(n) || /^(.)\1{4,}$/.test(n)) return '';
        return sha256('aogd-negados-v1|' + n).slice(0, 16);
    }
    // Estadísticas de un conjunto de filas {fecha, sucursal, sku, cliente} (códigos): por SKU, clientes distintos, los que volvieron a pedirlo
    // en otra semana (≥ 2 semanas distintas) y el máximo de veces (día y sucursal) que un solo cliente lo pidió. Es lo mismo que calcula el Worker.
    function estadisticas(filas, corte, semanas) {
        const dia = f => Math.floor((Date.parse(corte + 'T12:00:00Z') - Date.parse(f + 'T12:00:00Z')) / 864e5), m = new Map();
        filas.forEach(r => { const d = dia(r.fecha); if (d < 0 || d >= 7 * semanas) return; const o = m.get(r.sku) || { sku: r.sku, c: new Map() }, c = o.c.get(r.cliente) || { sem: new Set(), n: 0 }; c.sem.add(Math.floor(d / 7)); c.n++; o.c.set(r.cliente, c); m.set(r.sku, o); });
        return [...m.values()].map(o => { const cs = [...o.c.values()]; return { sku: o.sku, clientes: cs.length, recurrentes: cs.filter(c => c.sem.size >= 2).length, max_veces: Math.max(...cs.map(c => c.n)), veces: cs.reduce((t, c) => t + c.n, 0) }; });
    }
    return { sha256, codigo, estadisticas };
});
