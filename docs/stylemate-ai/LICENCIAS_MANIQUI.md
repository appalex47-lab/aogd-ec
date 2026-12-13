# Maniquí 3D — procedencia y licencias (P2)

| Recurso | Origen | Licencia | Evidencia verificada |
|---|---|---|---|
| Malla base (`base.obj`) | MakeHuman community, `makehuman/data/3dobjs/base.obj` | **CC0 1.0** | Cabecera del archivo: «explicitly released as CC0 in september 2020»; `LICENSE.md` §C (malla base, proxies, targets y texturas = CC0). |
| Morph targets (`targets/macrodetails/*.target`) | MakeHuman community | **CC0 1.0** | `LICENSE.md` §C. Se usan 20: 3 razas × 2 géneros promediados + rejilla músculo×peso (hombre y mujer). |
| Esqueleto (`default.mhskel`) y pesos (`default_weights.mhw`) | MakeHuman community | **CC0 1.0** | Campo `"license": "CC0"` dentro de ambos JSON. |
| Código de MakeHuman | — | AGPL | **No se usa** ni se copia. Solo se leen los datos CC0. |
| `mannequin_v1.bin` | Derivado de lo anterior con `tools/mannequin/build_asset.py` | CC0 (derivado de CC0) | `LICENSE.md` §D: lo exportado no lleva reclamo del proyecto. |

Modificaciones propias sobre los datos: cabeza original descartada y reemplazada por una malla lisa regular soldada al cuello (sin ojos, nariz, boca, orejas ni cabello), alisado de pecho/ombligo/cuello, recorte a 20 targets y 52 huesos de brazos/manos, formato binario propio. Todo reproducible con el script (solo Python + numpy).

Filament y gltfio (Apache 2.0, Google) se usan como dependencias Maven. No hay servicios externos, claves, compras ni fotos del usuario involucradas.
