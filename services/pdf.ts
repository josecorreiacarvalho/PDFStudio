import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import { PDFDocument } from "pdf-lib";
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

