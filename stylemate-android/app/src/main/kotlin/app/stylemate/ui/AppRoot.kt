package app.stylemate.ui

import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import app.stylemate.di.SettingsStore
import app.stylemate.ui.accessory.AccessoryFormScreen
import app.stylemate.ui.garment.CameraScreen
import app.stylemate.ui.garment.GarmentDetailScreen
import app.stylemate.ui.garment.GarmentFormScreen
import app.stylemate.ui.main.MainScaffold
import app.stylemate.ui.onboarding.OnboardingScreen
import app.stylemate.ui.photo.PhotoReviewScreen
import app.stylemate.ui.review.ReviewScreen
import app.stylemate.ui.theme.Ivory
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject

@HiltViewModel
class AppViewModel @Inject constructor(settings: SettingsStore) : ViewModel() {
    /** `null` mientras se lee la preferencia; evita parpadear el onboarding. */
    val onboardingCompleted: StateFlow<Boolean?> =
        settings.onboardingCompleted.map<Boolean, Boolean?> { it }.stateIn(viewModelScope, SharingStarted.Eagerly, null)
}

object Routes {
    const val MAIN = "main"
    const val CAMERA = "camera"
    const val NEW_GARMENT = "newGarment?photo={photo}&processed={processed}"
    const val REVIEW_PHOTO = "reviewPhoto?photo={photo}"
    const val DETAIL = "garment/{id}"
    const val EDIT = "garment/{id}/edit"
    const val CAMERA_ACCESSORY = "cameraAccessory"
    const val NEW_ACCESSORY = "newAccessory?photo={photo}&processed={processed}"
    const val REVIEW_ACCESSORY_PHOTO = "reviewAccessoryPhoto?photo={photo}"
    const val ACCESSORY = "accessory/{id}"
    const val REVIEW = "review"
    const val BATCH = "batch"
    const val TRENDS = "trends"
    const val PERSONAL_COLOR = "personalColor"
    const val EDIT_PHOTO = "editPhoto?processed={processed}&base={base}"

    fun newGarment(photo: Uri, processed: Uri? = null) = "newGarment?photo=${Uri.encode(photo.toString())}&processed=${processed?.let { Uri.encode(it.toString()) }.orEmpty()}"
    fun reviewPhoto(photo: Uri) = "reviewPhoto?photo=${Uri.encode(photo.toString())}"
    fun editPhoto(processed: Uri, base: Uri?) = "editPhoto?processed=${Uri.encode(processed.toString())}&base=${base?.let { Uri.encode(it.toString()) }.orEmpty()}"
    fun detail(id: String) = "garment/$id"
    fun edit(id: String) = "garment/$id/edit"
    fun newAccessory(photo: Uri, processed: Uri? = null) = "newAccessory?photo=${Uri.encode(photo.toString())}&processed=${processed?.let { Uri.encode(it.toString()) }.orEmpty()}"
    fun reviewAccessoryPhoto(photo: Uri) = "reviewAccessoryPhoto?photo=${Uri.encode(photo.toString())}"
    fun accessory(id: String) = "accessory/$id"
}

@Composable
fun AppRoot(vm: AppViewModel = hiltViewModel()) {
    val completed by vm.onboardingCompleted.collectAsStateWithLifecycle()
    when (completed) {
        null -> Box(Modifier.fillMaxSize().background(Ivory))
        false -> OnboardingScreen()
        true -> AppNavigation()
    }
}

@Composable
private fun AppNavigation() {
    val nav = rememberNavController()
    NavHost(navController = nav, startDestination = Routes.MAIN) {
        composable(Routes.MAIN) {
            MainScaffold(
                onOpenCamera = { nav.navigate(Routes.CAMERA) },
                onNewGarmentFromPhoto = { nav.navigate(Routes.reviewPhoto(it)) },
                onOpenGarment = { nav.navigate(Routes.detail(it)) },
                onOpenCameraAccessory = { nav.navigate(Routes.CAMERA_ACCESSORY) },
                onNewAccessoryFromPhoto = { nav.navigate(Routes.newAccessory(it)) },
                onOpenAccessory = { nav.navigate(Routes.accessory(it)) },
                onOpenReview = { nav.navigate(Routes.REVIEW) },
                onOpenBatch = { nav.navigate(Routes.BATCH) },
                onOpenTrends = { nav.navigate(Routes.TRENDS) },
                onOpenPersonalColor = { nav.navigate(Routes.PERSONAL_COLOR) },
            )
        }
        composable(Routes.PERSONAL_COLOR) { app.stylemate.ui.personalcolor.PersonalColorScreen(onBack = { nav.popBackStack() }) }
        composable(Routes.TRENDS) { app.stylemate.ui.trends.TrendsScreen(onBack = { nav.popBackStack() }) }
        composable(Routes.BATCH) { app.stylemate.ui.batch.BatchScreen(onBack = { nav.popBackStack() }) }
        composable(Routes.REVIEW) { app.stylemate.ui.review.ReviewScreen(onBack = { nav.popBackStack() }) }
        composable(Routes.CAMERA) {
            CameraScreen(
                onCaptured = { uri -> nav.navigate(Routes.reviewPhoto(uri)) { popUpTo(Routes.CAMERA) { inclusive = true } } },
                onClose = { nav.popBackStack() },
            )
        }
        composable(Routes.CAMERA_ACCESSORY) {
            CameraScreen(
                onCaptured = { uri -> nav.navigate(Routes.reviewAccessoryPhoto(uri)) { popUpTo(Routes.CAMERA_ACCESSORY) { inclusive = true } } },
                onClose = { nav.popBackStack() },
            )
        }
        composable(
            Routes.NEW_ACCESSORY,
            arguments = listOf(
                navArgument("photo") { type = NavType.StringType; nullable = true; defaultValue = null },
                navArgument("processed") { type = NavType.StringType; nullable = true; defaultValue = null },
            ),
        ) { AccessoryFormScreen(onClose = { nav.popBackStack() }) }
        composable(
            Routes.REVIEW_ACCESSORY_PHOTO,
            arguments = listOf(navArgument("photo") { type = NavType.StringType; nullable = true; defaultValue = null }),
        ) { entry ->
            val edited by entry.savedStateHandle.getStateFlow<String?>("edited", null).collectAsStateWithLifecycle()
            PhotoReviewScreen(
                editedUri = edited?.let { Uri.parse(it) },
                onEditedConsumed = { entry.savedStateHandle["edited"] = null },
                onEdit = { processed, base -> nav.navigate(Routes.editPhoto(processed, base)) },
                onUse = { photo, processed -> nav.navigate(Routes.newAccessory(photo, processed)) { popUpTo(Routes.REVIEW_ACCESSORY_PHOTO) { inclusive = true } } },
                onRetake = { nav.navigate(Routes.CAMERA_ACCESSORY) { popUpTo(Routes.REVIEW_ACCESSORY_PHOTO) { inclusive = true } } },
                onClose = { nav.popBackStack() },
            )
        }
        composable(Routes.ACCESSORY, arguments = listOf(navArgument("id") { type = NavType.StringType })) {
            AccessoryFormScreen(onClose = { nav.popBackStack() })
        }
        composable(
            Routes.REVIEW_PHOTO,
            arguments = listOf(navArgument("photo") { type = NavType.StringType; nullable = true; defaultValue = null }),
        ) { entry ->
            val edited by entry.savedStateHandle.getStateFlow<String?>("edited", null).collectAsStateWithLifecycle()
            PhotoReviewScreen(
                editedUri = edited?.let { Uri.parse(it) },
                onEditedConsumed = { entry.savedStateHandle["edited"] = null },
                onEdit = { processed, base -> nav.navigate(Routes.editPhoto(processed, base)) },
                onUse = { photo, processed -> nav.navigate(Routes.newGarment(photo, processed)) { popUpTo(Routes.REVIEW_PHOTO) { inclusive = true } } },
                onRetake = { nav.navigate(Routes.CAMERA) { popUpTo(Routes.REVIEW_PHOTO) { inclusive = true } } },
                onClose = { nav.popBackStack() },
            )
        }
        composable(
            Routes.EDIT_PHOTO,
            arguments = listOf(
                navArgument("processed") { type = NavType.StringType; nullable = true; defaultValue = null },
                navArgument("base") { type = NavType.StringType; nullable = true; defaultValue = null },
            ),
        ) {
            app.stylemate.ui.photo.EditPhotoScreen(
                onCancel = { nav.popBackStack() },
                onDone = { uri -> nav.previousBackStackEntry?.savedStateHandle?.set("edited", uri.toString()); nav.popBackStack() },
            )
        }
        composable(
            Routes.NEW_GARMENT,
            arguments = listOf(
                navArgument("photo") { type = NavType.StringType; nullable = true; defaultValue = null },
                navArgument("processed") { type = NavType.StringType; nullable = true; defaultValue = null },
            ),
        ) {
            GarmentFormScreen(onClose = { nav.popBackStack() })
        }
        composable(Routes.DETAIL, arguments = listOf(navArgument("id") { type = NavType.StringType })) { entry ->
            val id = entry.arguments?.getString("id").orEmpty()
            GarmentDetailScreen(onBack = { nav.popBackStack() }, onEdit = { nav.navigate(Routes.edit(id)) })
        }
        composable(Routes.EDIT, arguments = listOf(navArgument("id") { type = NavType.StringType })) {
            GarmentFormScreen(onClose = { nav.popBackStack() })
        }
    }
}
