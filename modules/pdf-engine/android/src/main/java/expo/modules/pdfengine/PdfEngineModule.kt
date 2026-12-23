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
import android.content.ContentValues
import android.provider.DocumentsContract
import android.provider.MediaStore
import android.os.Build
import android.os.Environment
import androidx.core.content.FileProvider
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper

class PdfEngineModule : Module() {

    private var pending: Promise? = null
    private val requestCode = 7351
    private var pendingPasta: Promise? = null
    private val requestCodePasta = 7352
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
        AsyncFunction("fecharPDFExterno") {
    val activity = appContext.currentActivity
        ?: throw IllegalStateException("Tela indisponível.")

    activity.runOnUiThread {
        activity.finish()
    }
}
        AsyncFunction("selecionarPasta") { promise: Promise ->

    val activity = appContext.currentActivity

    if (activity == null) {
        promise.reject("ACTIVITY", "Tela indisponível.", null)
        return@AsyncFunction
    }

    activity.runOnUiThread {
        if (pendingPasta != null) {
            promise.reject("BUSY", "Seletor já aberto.", null)
        } else {
            pendingPasta = promise

            try {
                val intent = Intent(
                    Intent.ACTION_OPEN_DOCUMENT_TREE
                ).apply {
                    addFlags(
                        Intent.FLAG_GRANT_READ_URI_PERMISSION or
                        Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                        Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
                        Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
                    )
                }

                activity.startActivityForResult(
                    intent,
                    requestCodePasta
                )

            } catch (e: Exception) {
                pendingPasta = null
                promise.reject("PASTA", e.message, e)
            }
        }
    }
}

AsyncFunction("criarPasta") { pastaUri: String, nome: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException("Contexto indisponível.")

    val nomePasta = nome.trim()

    require(
        nomePasta.isNotEmpty() &&
        nomePasta != "." &&
        nomePasta != ".." &&
        !nomePasta.contains("/") &&
        !nomePasta.contains("\\")
    ) {
        "Nome de pasta inválido."
    }

    val treeUri = Uri.parse(pastaUri)

    val documento = DocumentsContract.buildDocumentUriUsingTree(
        treeUri,
        DocumentsContract.getTreeDocumentId(treeUri)
    )

    val criada = DocumentsContract.createDocument(
        context.contentResolver,
        documento,
        DocumentsContract.Document.MIME_TYPE_DIR,
        nomePasta
    ) ?: throw IllegalStateException(
        "Não foi possível criar a pasta."
    )

    mapOf(
        "uri" to criada.toString(),
        "nome" to nomePasta
    )
}

AsyncFunction("salvarArquivo") {
    uri: String,
    pastaUri: String,
    nome: String,
    mimeType: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException("Contexto indisponível.")

    val resolver = context.contentResolver
    val origem = Uri.parse(uri)
    val nomeArquivo = nome.trim()

    require(
        nomeArquivo.isNotEmpty() &&
        nomeArquivo != "." &&
        nomeArquivo != ".." &&
        !nomeArquivo.contains("/") &&
        !nomeArquivo.contains("\\")
    ) {
        "Nome de arquivo inválido."
    }

    val pastaPadrao = pastaUri == "Download/PDFStudio"

    val destino = if (pastaPadrao) {

        require(Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            "Selecione uma pasta nos Ajustes."
        }

        val valores = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, nomeArquivo)
            put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
            put(
                MediaStore.MediaColumns.RELATIVE_PATH,
                "${Environment.DIRECTORY_DOWNLOADS}/PDFStudio/"
            )
            put(MediaStore.MediaColumns.IS_PENDING, 1)
        }

        resolver.insert(
            MediaStore.Downloads.EXTERNAL_CONTENT_URI,
            valores
        )

    } else {

        val treeUri = Uri.parse(pastaUri)

        val documento = if (
            DocumentsContract.isDocumentUri(context, treeUri)
        ) {
            treeUri
        } else {
            DocumentsContract.buildDocumentUriUsingTree(
                treeUri,
                DocumentsContract.getTreeDocumentId(treeUri)
            )
        }

        DocumentsContract.createDocument(
            resolver,
            documento,
            mimeType,
            nomeArquivo
        )

    } ?: throw IllegalStateException(
        "Não foi possível criar o arquivo."
    )

    try {
        val entrada = resolver.openInputStream(origem)
            ?: throw IllegalStateException(
                "Arquivo de origem indisponível."
            )

        entrada.use { input ->
            val saida = resolver.openOutputStream(destino)
                ?: throw IllegalStateException(
                    "Não foi possível gravar o arquivo."
                )

            saida.use { output ->
                input.copyTo(output)
            }
        }

        if (pastaPadrao) {
            val valores = ContentValues().apply {
                put(MediaStore.MediaColumns.IS_PENDING, 0)
            }

            resolver.update(destino, valores, null, null)
        }

        destino.toString()

    } catch (e: Exception) {
        runCatching {
            if (pastaPadrao) {
                resolver.delete(destino, null, null)
            } else {
                DocumentsContract.deleteDocument(resolver, destino)
            }
        }

        throw e
    }
}

AsyncFunction("abrirArquivo") { uri: String, mimeType: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException("Contexto indisponível.")

    val origem = Uri.parse(uri)

    val endereco = if (origem.scheme == "file") {

        val arquivo = File(
            origem.path ?: throw IllegalArgumentException(
                "Arquivo inválido."
            )
        )

        require(arquivo.exists()) {
            "Arquivo não encontrado."
        }

        FileProvider.getUriForFile(
            context,
            "${context.packageName}.pdfstudio.files",
            arquivo
        )

    } else {
        origem
    }

    val intent = Intent(Intent.ACTION_VIEW).apply {
        setDataAndType(endereco, mimeType)

        addFlags(
            Intent.FLAG_GRANT_READ_URI_PERMISSION or
            Intent.FLAG_ACTIVITY_NEW_TASK
        )
    }

    context.startActivity(intent)
}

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
        
AsyncFunction("renderizarPagina") { uri: String, numero: Int ->

    val context = appContext.reactContext
        ?: throw IllegalStateException("Contexto indisponível.")

    val descriptor = context.contentResolver
        .openFileDescriptor(Uri.parse(uri), "r")
        ?: throw IllegalStateException("Não foi possível abrir o PDF.")

    PdfRenderer(descriptor).use { renderer ->

        require(numero in 1..renderer.pageCount) {
            "Página inválida."
        }

        renderer.openPage(numero - 1).use { pagina ->

            val escala = minOf(
                2f,
                1800f / maxOf(pagina.width, pagina.height)
            )

            val bitmap = Bitmap.createBitmap(
                (pagina.width * escala).toInt().coerceAtLeast(1),
                (pagina.height * escala).toInt().coerceAtLeast(1),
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

                val pasta = File(
                    context.cacheDir,
                    "PDFStudio/Assinaturas"
                )

                pasta.mkdirs()

                val destino = File(
                    pasta,
                    "${UUID.randomUUID()}.png"
                )

                destino.outputStream().use { saida ->
                    check(
                        bitmap.compress(
                            Bitmap.CompressFormat.PNG,
                            100,
                            saida
                        )
                    ) {
                        "Erro ao renderizar página."
                    }
                }

                mapOf(
                    "uri" to Uri.fromFile(destino).toString(),
                    "largura" to pagina.width,
                    "altura" to pagina.height,
                    "total" to renderer.pageCount
                )

            } finally {
                bitmap.recycle()
            }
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
        if (result.requestCode == requestCodePasta) {

    val promise = pendingPasta
    pendingPasta = null

    val uri = result.data?.data

    if (result.resultCode != Activity.RESULT_OK || uri == null) {
        promise?.resolve(mapOf("canceled" to true))
    } else {
        try {
            val flags = (result.data?.flags ?: 0) and (
                Intent.FLAG_GRANT_READ_URI_PERMISSION or
                Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            )

            activity.contentResolver
                .takePersistableUriPermission(uri, flags)

            val nome = DocumentsContract
                .getTreeDocumentId(uri)
                .substringAfter(":")
                .ifBlank { "Armazenamento" }

            promise?.resolve(
                mapOf(
                    "canceled" to false,
                    "pasta" to mapOf(
                        "uri" to uri.toString(),
                        "nome" to nome
                    )
                )
            )

        } catch (e: Exception) {
            promise?.reject("PASTA", e.message, e)
        }
    }
}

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