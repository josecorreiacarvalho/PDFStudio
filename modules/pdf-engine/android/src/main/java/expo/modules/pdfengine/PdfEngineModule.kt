package expo.modules.pdfengine

import android.app.Activity
import android.content.Intent
import android.provider.OpenableColumns
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.UUID

class PdfEngineModule : Module() {

    private var pending: Promise? = null
    private val requestCode = 7351

    override fun definition() = ModuleDefinition {
        Name("PdfEngine")

        AsyncFunction("selecionarPDF") { multiple: Boolean, promise: Promise ->

            val activity = appContext.currentActivity

            if (activity == null) {
                promise.reject("ACTIVITY", "Tela indisponível.", null)
                return@AsyncFunction
            }

            activity.runOnUiThread {
                if (pending != null) {
                    promise.reject("BUSY", "Seletor já aberto.", null)
                } else {
                    pending = promise

                    try {
                        val intent = Intent(
                            "com.jcorreiacarvalho.archive.PICK_FILES"
                        ).apply {
                            setPackage("com.jcorreiacarvalho.archive")
                            type = "application/pdf"
                            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple)
                        }

                        activity.startActivityForResult(intent, requestCode)

                    } catch (e: Exception) {
                        pending = null
                        promise.reject(
                            "ARCHIVE",
                            "Não foi possível abrir o Archive.",
                            e
                        )
                    }
                }
            }
        }

        OnActivityResult { activity, result ->

            if (result.requestCode == requestCode) {
                val promise = pending
                pending = null

                if (result.resultCode != Activity.RESULT_OK) {
                    promise?.resolve(
                        mapOf("canceled" to true)
                    )
                } else {
                    try {
                        val intent = result.data
                        val uris = mutableListOf<android.net.Uri>()

                        intent?.clipData?.let { clip ->
                            for (i in 0 until clip.itemCount) {
                                uris.add(clip.getItemAt(i).uri)
                            }
                        }

                        if (uris.isEmpty()) {
                            intent?.data?.let { uris.add(it) }
                        }

                        val arquivos = uris.distinct().map { uri ->

                            var nome = "Documento.pdf"

                            activity.contentResolver.query(
                                uri,
                                arrayOf(OpenableColumns.DISPLAY_NAME),
                                null,
                                null,
                                null
                            )?.use { cursor ->
                                if (cursor.moveToFirst()) {
                                    nome = cursor.getString(0)
                                        ?: nome
                                }
                            }

                            val destino = File(
                                activity.cacheDir,
                                "${UUID.randomUUID()}.pdf"
                            )

                            val input = activity.contentResolver
                                .openInputStream(uri)
                                ?: throw IllegalStateException(
                                    "PDF indisponível."
                                )

                            input.use { origem ->
                                destino.outputStream().use { saida ->
                                    origem.copyTo(saida)
                                }
                            }

                            mapOf(
                                "uri" to android.net.Uri
                                    .fromFile(destino).toString(),
                                "name" to nome,
                                "size" to destino.length().toDouble()
                            )
                        }

                        promise?.resolve(
                            mapOf(
                                "canceled" to arquivos.isEmpty(),
                                "assets" to arquivos
                            )
                        )

                    } catch (e: Exception) {
                        promise?.reject(
                            "PDF",
                            e.message ?: "Erro ao importar PDF.",
                            e
                        )
                    }
                }
            }
        }
    }
}