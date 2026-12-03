import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import {
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
} from "pdf-lib";

export async function salvarPDF(
  documento: PDFDocument,
  nome: string
) {
  const base64 = await documento.saveAsBase64();

  const pasta = FileSystem.documentDirectory + "PDFStudio/";

  await FileSystem.makeDirectoryAsync(pasta, {
    intermediates: true,
  });

  const destino = pasta + Date.now() + "-" + nome + ".pdf";

  await FileSystem.writeAsStringAsync(destino, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return destino;
}

export async function carregarPDF(uri: string) {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return PDFDocument.load(base64);
}

export async function unirPDFs(uris: string[]) {
  const novo = await PDFDocument.create();

  for (const uri of uris) {
    const original = await carregarPDF(uri);

    const paginas = await novo.copyPages(
      original,
      original.getPageIndices()
    );

    paginas.forEach((pagina) => novo.addPage(pagina));
  }

  return salvarPDF(novo, "PDFs-unidos");
}

export async function extrairPaginas(
  uri: string,
  inicio: number,
  fim: number
) {
  const original = await carregarPDF(uri);

  if (
    !Number.isInteger(inicio) ||
    !Number.isInteger(fim) ||
    inicio < 1 ||
    fim < inicio ||
    fim > original.getPageCount()
  ) {
    throw new Error("Intervalo de páginas inválido.");
  }

  const novo = await PDFDocument.create();

  const indices = Array.from(
    { length: fim - inicio + 1 },
    (_, i) => inicio - 1 + i
  );

  const paginas = await novo.copyPages(original, indices);

  paginas.forEach((pagina) => novo.addPage(pagina));

  return salvarPDF(novo, "Paginas-extraidas");
}

export async function imagensParaPDF(uris: string[]) {
  const documento = await PDFDocument.create();

  for (const uri of uris) {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const imagem = base64.startsWith("iVBOR")
      ? await documento.embedPng(base64)
      : await documento.embedJpg(base64);

    const pagina = documento.addPage([595.28, 841.89]);

    const escala = Math.min(
      555.28 / imagem.width,
      801.89 / imagem.height
    );

    const largura = imagem.width * escala;
    const altura = imagem.height * escala;

    pagina.drawImage(imagem, {
      x: (595.28 - largura) / 2,
      y: (841.89 - altura) / 2,
      width: largura,
      height: altura,
    });
  }

  return salvarPDF(documento, "Imagens-convertidas");
}

export async function textoParaPDF(texto: string) {
  const seguro = texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const resultado = await Print.printToFileAsync({
    html: `
      <html>
        <head>
          <meta charset="UTF-8">
        </head>
        <body style="padding:30px;font-size:16px;">
          <div style="white-space:pre-wrap;">${seguro}</div>
        </body>
      </html>
    `,
  });

  const documento = await carregarPDF(resultado.uri);

  return salvarPDF(documento, "Texto-convertido");
}
export async function dividirPDF(
  uri: string,
  paginasPorArquivo: number = 1
) {
  const original = await carregarPDF(uri);
  const total = original.getPageCount();

  if (
    !Number.isInteger(paginasPorArquivo) ||
    paginasPorArquivo < 1 ||
    paginasPorArquivo > total
  ) {
    throw new Error("Quantidade de páginas inválida.");
  }

  const arquivos: string[] = [];

  for (
    let inicio = 0;
    inicio < total;
    inicio += paginasPorArquivo
  ) {
    const novo = await PDFDocument.create();

    const fim = Math.min(
      inicio + paginasPorArquivo,
      total
    );

    const indices = Array.from(
      { length: fim - inicio },
      (_, i) => inicio + i
    );

    const paginas = await novo.copyPages(
      original,
      indices
    );

    paginas.forEach((pagina) => novo.addPage(pagina));

    const destino = await salvarPDF(
      novo,
      `Paginas-${inicio + 1}-${fim}`
    );

    arquivos.push(destino);
  }

  return arquivos;
}

export async function excluirPaginas(
  uri: string,
  paginasExcluir: number[]
) {
  const original = await carregarPDF(uri);
  const total = original.getPageCount();

  const excluir = [...new Set(paginasExcluir)];

  if (
    excluir.length === 0 ||
    excluir.some(
      (pagina) =>
        !Number.isInteger(pagina) ||
        pagina < 1 ||
        pagina > total
    )
  ) {
    throw new Error("Selecione páginas válidas.");
  }

  if (excluir.length >= total) {
    throw new Error(
      "O PDF precisa manter pelo menos uma página."
    );
  }

  excluir
    .sort((a, b) => b - a)
    .forEach((pagina) => {
      original.removePage(pagina - 1);
    });

  return salvarPDF(
    original,
    "PDF-paginas-removidas"
  );
}

export async function contarPaginas(uri: string) {
  const documento = await carregarPDF(uri);

  return documento.getPageCount();
}
export async function reorganizarPaginas(
  uri: string,
  ordem: number[]
) {
  const original = await carregarPDF(uri);
  const total = original.getPageCount();

  if (
    ordem.length !== total ||
    new Set(ordem).size !== total ||
    ordem.some(
      (p) => !Number.isInteger(p) || p < 1 || p > total
    )
  ) {
    throw new Error("Ordem de páginas inválida.");
  }

  const novo = await PDFDocument.create();

  const paginas = await novo.copyPages(
    original,
    ordem.map((p) => p - 1)
  );

  paginas.forEach((pagina) => novo.addPage(pagina));

  return salvarPDF(novo, "PDF-reorganizado");
}

export async function adicionarMarcaDagua(
  uri: string,
  texto: string
) {
  if (!texto.trim()) {
    throw new Error("Digite a marca-d'água.");
  }

  const documento = await carregarPDF(uri);
  const fonte = await documento.embedFont(
    StandardFonts.HelveticaBold
  );

  documento.getPages().forEach((pagina) => {
    const { width, height } = pagina.getSize();

    const tamanho = Math.min(
      48,
      (width * 0.7) /
        fonte.widthOfTextAtSize(texto, 1)
    );

    const largura = fonte.widthOfTextAtSize(
      texto,
      tamanho
    );

    const angulo = Math.PI / 4;

    pagina.drawText(texto, {
      x: width / 2 - (largura / 2) * Math.cos(angulo),
      y: height / 2 - (largura / 2) * Math.sin(angulo),
      size: tamanho,
      font: fonte,
      color: rgb(0.45, 0.45, 0.45),
      opacity: 0.20,
      rotate: degrees(45),
    });
  });

  return salvarPDF(documento, "PDF-marca-dagua");
}
export async function comprimirPDF(uri: string) {
  const original = await FileSystem.getInfoAsync(uri);

  if (!original.exists) {
    throw new Error("PDF não encontrado.");
  }

  const documento = await carregarPDF(uri);

  const base64 = await documento.saveAsBase64({
    useObjectStreams: true,
    addDefaultPage: false,
    updateFieldAppearances: false,
  });

  const pasta =
    FileSystem.documentDirectory + "PDFStudio/";

  await FileSystem.makeDirectoryAsync(pasta, {
    intermediates: true,
  });

  const destino =
    pasta + Date.now() + "-PDF-comprimido.pdf";

  await FileSystem.writeAsStringAsync(destino, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const comprimido =
    await FileSystem.getInfoAsync(destino);

  if (!comprimido.exists) {
    throw new Error("Não foi possível comprimir o PDF.");
  }

  const antes = original.size;
  const depois = comprimido.size;

  if (depois >= antes) {
    await FileSystem.deleteAsync(destino, {
      idempotent: true,
    });

    return {
      uri,
      antes,
      depois: antes,
      reducao: 0,
    };
  }

  return {
    uri: destino,
    antes,
    depois,
    reducao: ((antes - depois) / antes) * 100,
  };
}