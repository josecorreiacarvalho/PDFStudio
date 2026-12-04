import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import {
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
} from "pdf-lib";
import * as XLSX from "xlsx";
import JSZip from "jszip";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import PdfEngine from "../modules/pdf-engine";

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
export async function wordParaPDF(uri: string) {
  const mammoth = require("mammoth/mammoth.browser");

  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const binario = atob(base64);
  const bytes = new Uint8Array(binario.length);

  for (let i = 0; i < binario.length; i++) {
    bytes[i] = binario.charCodeAt(i);
  }

  const convertido = await mammoth.convertToHtml({
    arrayBuffer: bytes.buffer,
  });

  const resultado = await Print.printToFileAsync({
    width: 595,
    height: 842,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            @page {
              size: A4;
              margin: 20mm;
            }

            body {
              font-family: Arial, sans-serif;
              font-size: 12pt;
              line-height: 1.5;
              color: #000000;
              overflow-wrap: break-word;
            }

            img {
              max-width: 100%;
              height: auto;
            }

            table {
              width: 100%;
              border-collapse: collapse;
            }

            td, th {
              border: 1px solid #999999;
              padding: 6px;
            }

            h1, h2, h3 {
              page-break-after: avoid;
            }

            tr {
              page-break-inside: avoid;
            }
          </style>
        </head>

        <body>
          ${convertido.value}
        </body>
      </html>
    `,
  });

  const documento = await carregarPDF(resultado.uri);

  return salvarPDF(documento, "Word-convertido");
}
function escaparHTML(texto: string) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function gerarPDFdeHTML(
  conteudo: string,
  nome: string,
  paisagem = false
) {
  const resultado = await Print.printToFileAsync({
    width: paisagem ? 842 : 595,
    height: paisagem ? 595 : 842,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            @page {
              margin: 15mm;
            }

            body {
              font-family: Arial, sans-serif;
              font-size: 11pt;
              color: #000;
              overflow-wrap: break-word;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              table-layout: fixed;
            }

            td, th {
              border: 1px solid #999;
              padding: 5px;
              overflow-wrap: break-word;
            }

            tr {
              page-break-inside: avoid;
            }

            h2 {
              color: #1E293B;
            }

            .nova-pagina {
              page-break-before: always;
            }
          </style>
        </head>
        <body>
          ${conteudo}
        </body>
      </html>
    `,
  });

  const documento = await carregarPDF(resultado.uri);

  return salvarPDF(documento, nome);
}

export async function excelParaPDF(uri: string) {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const planilha = XLSX.read(base64, {
    type: "base64",
  });

  const conteudo = planilha.SheetNames.map(
    (nome, indice) => {
      const aba = planilha.Sheets[nome];

      const linhas = XLSX.utils.sheet_to_json<string[]>(aba, {
        header: 1,
        raw: false,
        defval: "",
      });

      const tabela = linhas
        .map(
          (linha) =>
            `<tr>${linha
              .map(
                (celula) =>
                  `<td>${escaparHTML(String(celula ?? ""))}</td>`
              )
              .join("")}</tr>`
        )
        .join("");

      return `
        <section class="${indice > 0 ? "nova-pagina" : ""}">
          <h2>${escaparHTML(nome)}</h2>
          <table>${tabela}</table>
        </section>
      `;
    }
  ).join("");

  return gerarPDFdeHTML(
    conteudo,
    "Excel-convertido",
    true
  );
}

export async function powerPointParaPDF(uri: string) {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const zip = await JSZip.loadAsync(base64, {
    base64: true,
  });

  const slides = Object.keys(zip.files)
    .filter((nome) =>
      /^ppt\/slides\/slide\d+\.xml$/.test(nome)
    )
    .sort((a, b) => {
      const numeroA = Number(a.match(/slide(\d+)/)?.[1]);
      const numeroB = Number(b.match(/slide(\d+)/)?.[1]);

      return numeroA - numeroB;
    });

  if (!slides.length) {
    throw new Error("Nenhum slide encontrado.");
  }

  const paginas: string[] = [];

  for (let i = 0; i < slides.length; i++) {
    const arquivo = zip.file(slides[i]);

    if (!arquivo) continue;

    const xml = await arquivo.async("string");

    const paragrafos = Array.from(
      xml.matchAll(/<a:p(?:\s[^>]*)?>[\s\S]*?<\/a:p>/g)
    );

    const textos = paragrafos.map((paragrafo) => {
      const partes = Array.from(
        paragrafo[0].matchAll(
          /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g
        )
      );

      return partes
        .map((parte) =>
          escaparHTML(
            parte[1]
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">")
              .replace(/&quot;/g, '"')
              .replace(/&apos;/g, "'")
              .replace(/&amp;/g, "&")
          )
        )
        .join("");
    });

    paginas.push(`
      <section class="${i > 0 ? "nova-pagina" : ""}">
        <h2>Slide ${i + 1}</h2>

        ${textos
          .filter((texto) => texto.trim())
          .map(
            (texto) =>
              `<p style="font-size:18pt;">${texto}</p>`
          )
          .join("")}
      </section>
    `);
  }

  return gerarPDFdeHTML(
    paginas.join(""),
    "PowerPoint-convertido",
    true
  );
}

export async function pdfParaWord(uri: string) {
  const paginas = await PdfEngine.extrairTextoPDF(uri);

  const documento = new Document({
    sections: paginas.map((pagina) => ({
      children: pagina.split(/\r?\n/).map(
        (linha) =>
          new Paragraph({
            children: [
              new TextRun({
                text: linha,
                font: "Arial",
                size: 24,
              }),
            ],
          })
      ),
    })),
  });

  const base64 = await Packer.toBase64String(documento);

  const pasta =
    FileSystem.documentDirectory + "PDFStudio/";

  await FileSystem.makeDirectoryAsync(pasta, {
    intermediates: true,
  });

  const destino =
    pasta + Date.now() + "-PDF-convertido.docx";

  await FileSystem.writeAsStringAsync(destino, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return destino;
}
export async function assinarPDF(
  uri: string,
  assinatura: string,
  numeroPagina: number,
  x: number,
  y: number,
  largura: number
) {
  const documento = await carregarPDF(uri);

  if (
    !Number.isInteger(numeroPagina) ||
    numeroPagina < 1 ||
    numeroPagina > documento.getPageCount()
  ) {
    throw new Error("Página inválida.");
  }

  const base64 = assinatura.startsWith("data:")
    ? assinatura.split(",")[1]
    : await FileSystem.readAsStringAsync(assinatura, {
        encoding: FileSystem.EncodingType.Base64,
      });

  const imagem = base64.startsWith("iVBOR")
    ? await documento.embedPng(base64)
    : await documento.embedJpg(base64);

  const pagina = documento.getPage(numeroPagina - 1);
  const caixa = pagina.getCropBox();
  const rotacao = ((pagina.getRotation().angle % 360) + 360) % 360;
  const invertida = rotacao === 90 || rotacao === 270;
  const tamanho = {
    width: invertida ? caixa.height : caixa.width,
    height: invertida ? caixa.width : caixa.height,
  };

  if (
    ![x, y, largura].every(Number.isFinite) ||
    largura <= 0
  ) {
    throw new Error("Posição ou tamanho inválido.");
  }

  const proporcao = imagem.height / imagem.width;

  const larguraFinal = Math.min(
    largura,
    tamanho.width,
    tamanho.height / proporcao
  );

  const alturaFinal = larguraFinal * proporcao;

  const posicaoX = Math.max(
    0,
    Math.min(x, tamanho.width - larguraFinal)
  );

  const py = Math.max(0, Math.min(y, tamanho.height - alturaFinal));
  let pxFinal = posicaoX;
  let pyFinal = caixa.height - py - alturaFinal;

  if (rotacao === 90) {
    pxFinal = py + alturaFinal;
    pyFinal = posicaoX;
  } else if (rotacao === 180) {
    pxFinal = caixa.width - posicaoX;
    pyFinal = py + alturaFinal;
  } else if (rotacao === 270) {
    pxFinal = caixa.width - py - alturaFinal;
    pyFinal = caixa.height - posicaoX;
  }

  pagina.drawImage(imagem, {
    x: caixa.x + pxFinal,
    y: caixa.y + pyFinal,
    width: larguraFinal,
    height: alturaFinal,
    rotate: degrees(rotacao),
  });

  return salvarPDF(documento, "PDF-assinado");
}
