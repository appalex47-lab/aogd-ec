# Generador del recurso del maniquí 3D (offline)

`build_asset.py` convierte los datos CC0 de MakeHuman (https://github.com/makehumancommunity/makehuman, carpeta `makehuman/data`) en
`core/model/src/main/resources/mannequin3d/mannequin_v1.bin`, el único archivo que lee la app. No se ejecuta al compilar la app.

Entradas (se descargan una vez a una carpeta local, p. ej. `mh/`; todas son CC0 1.0):
- `3dobjs/base.obj`
- `targets/macrodetails/universal-{male,female}-young-{min,average,max}muscle-{min,average,max}weight.target`
- `targets/macrodetails/{african,asian,caucasian}-{male,female}-young.target`
- `rigs/default.mhskel` y `rigs/default_weights.mhw`

Uso: `python3 build_asset.py <carpeta_mh> <salida.bin>` (solo requiere numpy).

Qué hace: deja solo la malla del cuerpo, neutraliza la cabeza (superficie lisa ajustada a la forma del cráneo; sin ojos, nariz, boca ni orejas),
congela la cabeza ante los morphs, guarda los morph targets de género/músculo/peso, el esqueleto de los brazos y sus pesos de skinning.
Licencias: ver `LICENCIAS_MANIQUI.md` en la raíz de `docs/stylemate-ai/`.
