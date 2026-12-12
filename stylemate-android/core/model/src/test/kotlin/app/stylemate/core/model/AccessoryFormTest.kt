package app.stylemate.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AccessoryFormTest {
    @Test fun `solo la categoria es obligatoria`() {
        assertFalse(AccessoryForm().canSave)
        assertTrue(AccessoryForm(category = AccessoryCategory.WATCH).canSave)
        assertFailsWith<IllegalArgumentException> { AccessoryForm().applyTo(null, "a1", 1) }
    }

    @Test fun `crear y editar conserva fechas y limpia vacios`() {
        val a = AccessoryForm(category = AccessoryCategory.BELT, name = "  ", notes = "").applyTo(null, "a1", 10)
        assertNull(a.name); assertNull(a.notes)
        assertEquals("Cinturones", a.displayName)
        val edited = AccessoryForm.of(a).copy(name = "Piel café", isFavorite = true).applyTo(a, "a1", 20)
        assertEquals(10, edited.createdAt); assertEquals(20, edited.updatedAt)
        assertEquals("Piel café", edited.displayName); assertTrue(edited.isFavorite)
    }
}
