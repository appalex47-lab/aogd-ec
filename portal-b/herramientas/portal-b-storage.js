/* Portal B · almacenamiento propio.
   El Portal B comparte el origen del sitio con el Portal A (mismo dominio y ruta base), así que comparte localStorage y sessionStorage.
   Este archivo antepone «portal_b:» a todas las claves de la aplicación para que B no lea ni pise el estado de A, y A no pise el de B.
   Única excepción: las claves de la sesión de Supabase («sb-…»), que se comparten a propósito para no volver a activar el dispositivo.
   Debe cargarse ANTES que cualquier otro script de la página. clear() solo borra las claves de B. */
(function (root) {
    'use strict';
    var PREFIJO = 'portal_b:', COMPARTIDAS = /^sb-/;
    var clave = function (k) { k = String(k); return (k.indexOf(PREFIJO) === 0 || COMPARTIDAS.test(k)) ? k : PREFIJO + k; };
    var proto = root.Storage && root.Storage.prototype; if (!proto || proto.__portalB) return;
    var get = proto.getItem, set = proto.setItem, rem = proto.removeItem, key = proto.key, clr = proto.clear;
    proto.getItem = function (k) { return get.call(this, clave(k)); };
    proto.setItem = function (k, v) { return set.call(this, clave(k), v); };
    proto.removeItem = function (k) { return rem.call(this, clave(k)); };
    proto.clear = function () { var st = this, ks = []; for (var i = 0; i < st.length; i++) { var k = key.call(st, i); if (k && k.indexOf(PREFIJO) === 0) ks.push(k); } ks.forEach(function (k) { rem.call(st, k); }); };
    proto.__portalB = true;
    root.PortalBAlmacen = { PREFIJO: PREFIJO, clave: clave };
})(typeof window !== 'undefined' ? window : globalThis);
