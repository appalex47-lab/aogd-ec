/* Formato compartido por la familia Promociones (ofertas y resumen): una sola definición de decimales, signos y nombres de mes.
   Sin dependencias. Los archivos de cálculo (*-calculo.js) NO lo usan: deben seguir corriendo solos en Node. */
(function (root) {
    const vacio = v => v === null || v === undefined || isNaN(v);
    const dec1 = v => vacio(v) ? '—' : v.toFixed(1).replace(/\.0$/, '');
    const signo = v => v > 0 ? '+' : v < 0 ? '−' : '';
    const conSigno = v => vacio(v) ? '—' : signo(v) + dec1(Math.abs(v));
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const nombreMes = ym => `${MESES[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
    const mesCorto = ym => `${MESES_CORTOS[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
    const API = { dec1, signo, conSigno, MESES, MESES_CORTOS, nombreMes, mesCorto };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Formato = API;
})(typeof window !== 'undefined' ? window : globalThis);
