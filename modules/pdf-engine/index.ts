import { requireNativeModule, EventEmitter } from "expo-modules-core";

export type PDFSelecionado = {
  uri: string;
  name: string;
  size: number;
};

export type PastaSelecionada = {
  uri: string;
  nome: string;
};

type ResultadoPasta =
  | { canceled: true }
  | { canceled: false; pasta: PastaSelecionada };

type Resultado =
  | { canceled: true }
  | { canceled: false; assets: PDFSelecionado[] };

type TipoArquivo =
  | "application/pdf"
  | "image/*"
  | "text/plain"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  | "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  | "application/vnd.ms-excel"
  | "application/vnd.openxmlformats-officedocument.presentationml.presentation";

export type PDFExterno = PDFSelecionado | { erro: string };

type PdfEngineModule = {
  renderizarPagina(uri: string, numero: number): Promise<{
  uri: string;
  largura: number;
  altura: number;
  total: number;
}>;
  converterPDF(uri: string, formato: "jpg" | "png"): Promise<string[]>;

  extrairTextoPDF(uri: string): Promise<string[]>;

  selecionarArquivo(
    tipo: TipoArquivo,
    multiple: boolean
  ): Promise<Resultado>;

  receberPDFExterno(): Promise<PDFSelecionado | null>;

  selecionarPasta(): Promise<ResultadoPasta>;

  criarPasta(
    pastaUri: string,
    nome: string
  ): Promise<PastaSelecionada>;

  salvarArquivo(
    uri: string,
    pastaUri: string,
    nome: string,
    mimeType: string
  ): Promise<string>;

  abrirArquivo(
    uri: string,
    mimeType: string
  ): Promise<void>;
};

const Native = requireNativeModule<PdfEngineModule>("PdfEngine");

const emitter = new EventEmitter<{
  onPDFExterno: (arquivo: PDFExterno) => void;
}>(Native as any);

export default {
  renderizarPagina: (uri: string, numero: number) =>
  Native.renderizarPagina(uri, numero),
  converterPDF: (uri: string, formato: "jpg" | "png") =>
    Native.converterPDF(uri, formato),

  extrairTextoPDF: (uri: string) =>
    Native.extrairTextoPDF(uri),

  selecionarPDF: (multiple: boolean) =>
    Native.selecionarArquivo("application/pdf", multiple),

  selecionarImagens: (multiple: boolean) =>
    Native.selecionarArquivo("image/*", multiple),

  selecionarTXT: () =>
    Native.selecionarArquivo("text/plain", false),

  selecionarWord: () =>
    Native.selecionarArquivo(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      false
    ),

  selecionarExcel: () =>
    Native.selecionarArquivo(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      false
    ),

  selecionarExcelAntigo: () =>
    Native.selecionarArquivo(
      "application/vnd.ms-excel",
      false
    ),

  selecionarPowerPoint: () =>
    Native.selecionarArquivo(
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      false
    ),

  receberPDFExterno: () =>
    Native.receberPDFExterno(),

  ouvirPDFExterno: (callback: (arquivo: PDFExterno) => void) =>
    emitter.addListener("onPDFExterno", callback),

  selecionarPasta: () =>
    Native.selecionarPasta(),

  criarPasta: (pastaUri: string, nome: string) =>
    Native.criarPasta(pastaUri, nome),

  salvarArquivo: (
    uri: string,
    pastaUri: string,
    nome: string,
    mimeType: string
  ) =>
    Native.salvarArquivo(uri, pastaUri, nome, mimeType),

  abrirArquivo: (uri: string, mimeType: string) =>
    Native.abrirArquivo(uri, mimeType),
};