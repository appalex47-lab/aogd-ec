package app.stylemate.core.model.photo

import kotlin.math.max

/**
 * Quita el gancho cuando asoma por arriba de la prenda. No lo reconoce como objeto: se apoya en su forma.
 * El gancho (gancho metálico, cuello del gancho) es una estructura **delgada** en la parte superior y cerca del
 * centro; la prenda es **ancha**. Se calcula qué partes delgadas hay arriba (apertura morfológica) y solo se
 * eliminan si cumplen todo esto:
 *  - están en el 30 % superior de la prenda,
 *  - dentro de la franja central (35–65 % del ancho),
 *  - y suman poco área (menos del 3 % de la prenda).
 * Así los tirantes (a los lados y en pareja), cordones y capuchas no se tocan. **Límite conocido:** la parte ancha
 * del gancho que queda visible junto al cuello, si es gruesa, no se elimina.
 */
object HangerTrimmer {
    fun trim(on: BooleanArray, w: Int, h: Int): BooleanArray {
        val box = MaskOps.boundingBox(on, w, h) ?: return on
        val area = on.count { it }
        val r = max(2, (box.width * 0.035).toInt())
        // Apertura: lo que sobrevive es "grueso"; lo demás, delgado.
        val opened = MaskOps.dilate(MaskOps.erode(on, w, h, r), w, h, r)
        val thin = BooleanArray(on.size) { on[it] && !opened[it] }

        val bandBottom = box.top + (box.height * 0.30).toInt()
        val xl = box.left + (box.width * 0.30).toInt(); val xr = box.left + (box.width * 0.70).toInt()
        // Candidatos: partes delgadas en la banda superior que ni siquiera tocan una zona gruesa lejos del centro.
        val candidate = BooleanArray(on.size)
        var cand = 0
        for (y in box.top..bandBottom.coerceAtMost(h - 1)) for (x in box.left..box.right) {
            val i = y * w + x
            if (thin[i] && x in xl..xr) { candidate[i] = true; cand++ }
        }
        if (cand == 0 || cand > area * 0.03) return on
        // Los tirantes u otras partes delgadas fuera de la franja central significan que arriba hay estructura
        // delgada legítima: en ese caso no se arriesga y se deja todo.
        var thinOutside = 0
        for (y in box.top..bandBottom.coerceAtMost(h - 1)) for (x in box.left..box.right) if (thin[y * w + x] && x !in xl..xr) thinOutside++
        if (thinOutside > cand * 0.5) return on

        // Se quita lo delgado central y se arrastra lo que quede desconectado (la punta del gancho).
        val out = BooleanArray(on.size) { on[it] && !candidate[it] }
        return MaskOps.removeSpecks(out, w, h, 0.02)
    }
}
