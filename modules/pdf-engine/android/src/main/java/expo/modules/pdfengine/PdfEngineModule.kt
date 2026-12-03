package expo.modules.pdfengine

import android.app.Activity
import android.content.Intent
import android.provider.OpenableColumns
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.UUID
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import android.net.Uri
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper

class PdfEngineModule : Module() {

    private var pending: Promise? = null
    private val requestCode = 7351
    private fun importarPDFExterno(intent: Intent): Map<String, Any>? {
    val uri = intent.data ?: return null
    val context = appContext.reactContext
        ?: throw IllegalStateException("Contexto indisponível.")

    require(uri.scheme == "content" || uri.scheme == "file") {
        "Endereço de arquivo incompatível."
    }

    var nome = "Documento.pdf"

    if (uri.scheme == "content") {
        context.contentResolver.query(
            uri,
            arrayOf(OpenableColumns.DISPLAY_NAME),
            null,
            null,
            null
        )?.use { cursor ->
            if (cursor.moveToFirst()) {
                nome = cursor.getString(0) ?: nome
            }
        }
    } else {
        nome = uri.lastPathSegment ?: nome
    }

    val pasta = File(context.cacheDir, "PDFStudio/Externos")
    pasta.mkdirs()

    val destino = File(pasta, "${UUID.randomUUID()}.pdf")

    try {
        val input = context.contentResolver.openInputStream(uri)
            ?: throw IllegalStateException("PDF indisponível.")

        input.use { origem ->
            destino.outputStream().use { saida ->
                origem.copyTo(saida)
            }
        }

        return mapOf(
            "uri" to Uri.fromFile(destino).toString(),
            "name" to nome,
            "size" to destino.length().toDouble()
        )
    } catch (e: Exception) {
        destino.delete()
        throw e
    }
}

    override fun definition() = ModuleDefinition {
        Name("PdfEngine")
        Events("onPDFExterno")

AsyncFunction("receberPDFExterno") {
    val activity = appContext.currentActivity
    val intent = activity?.intent

    if (intent != null && intent.action == Intent.ACTION_VIEW) {
        val arquivo = importarPDFExterno(intent)
        intent.action = Intent.ACTION_MAIN
        intent.data = null
        arquivo
    } else {
        null
    }
}

OnNewIntent { intent ->
    if (intent.action == Intent.ACTION_VIEW) {
        try {
            val arquivo = importarPDFExterno(intent)

            if (arquivo != null) {
                sendEvent("onPDFExterno", arquivo)
            }
        } catch (e: Exception) {
            sendEvent(
                "onPDFExterno",
                mapOf("erro" to (e.message ?: "Erro ao abrir PDF."))
            )
        }
    }
}

            AsyncFunction("extrairTextoPDF") { uri: String ->

            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Contexto indisponível."
                )

            PDFBoxResourceLoader.init(context)

            val input = context.contentResolver
                .openInputStream(Uri.parse(uri))
                ?: throw IllegalStateException(
                    "Não foi possível abrir o PDF."
                )

            input.use { origem ->

                PDDocument.load(origem).use { documento ->

                    val extrator = PDFTextStripper()
                    extrator.sortByPosition = true

                    val paginas = mutableListOf<String>()

                    for (i in 1..documento.numberOfPages) {
                        extrator.startPage = i
                        extrator.endPage = i

                        paginas.add(
                            extrator.getText(documento).trim()
                        )
                    }

                    require(paginas.any { it.isNotBlank() }) {
                        "Este PDF não contém texto extraível. Documentos digitalizados precisam de OCR."
                    }

                    paginas
                }
            }
        }
        
        AsyncFunction("converterPDF") { uri: String, formato: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException("Contexto indisponível.")

    val png = formato.lowercase() == "png"
    val extensao = if (png) "png" else "jpg"

    val pasta = File(
        context.cacheDir,
        "PDFStudio/${UUID.randomUUID()}"
    )

    pasta.mkdirs()

    val descriptor = context.contentResolver
        .openFileDescriptor(Uri.parse(uri), "r")
        ?: throw IllegalStateException("Não foi possível abrir o PDF.")

    val arquivos = mutableListOf<String>()

    PdfRenderer(descriptor).use { renderer ->

        for (i in 0 until renderer.pageCount) {

            renderer.openPage(i).use { pagina ->

                val escala = minOf(
                    2f,
                    2400f / maxOf(pagina.width, pagina.height)
                )

                val largura = (pagina.width * escala)
                    .toInt().coerceAtLeast(1)

                val altura = (pagina.height * escala)
                    .toInt().coerceAtLeast(1)

                val bitmap = Bitmap.createBitmap(
                    largura,
                    altura,
                    Bitmap.Config.ARGB_8888
                )

                try {
                    bitmap.eraseColor(Color.WHITE)

                    pagina.render(
                        bitmap,
                        null,
                        null,
                        PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY
                    )

                    val destino = File(
                        pasta,
                        "Pagina-${i + 1}.$extensao"
                    )

                    destino.outputStream().use { saida ->
                        val sucesso = bitmap.compress(
                            if (png)
                                Bitmap.CompressFormat.PNG
                            else
                                Bitmap.CompressFormat.JPEG,
                            95,
                            saida
                        )

                        check(sucesso) {
                            "Erro ao converter página."
                        }
                    }

                    arquivos.add(
                        Uri.fromFile(destino).toString()
                    )

                } finally {
                    bitmap.recycle()
                }
            }
        }
    }

    arquivos
}

        AsyncFunction("selecionarArquivo") { tipo: String, multiple: Boolean, promise: Promise ->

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
                            type = tipo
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

                            val extensao = nome.substringAfterLast(".", "").lowercase()

                                require(extensao in listOf(
                                        "pdf",
                                        "jpg",
                                        "jpeg",
                                        "png",
                                        "txt",
                                        "docx",
                                        "xls",
                                        "xlsx",
                                        "pptx"
                                    )) {
                                    "Formato de arquivo não suportado."
                                }

                                val destino = File(
                                    activity.cacheDir,
                                    "${UUID.randomUUID()}.$extensao"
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