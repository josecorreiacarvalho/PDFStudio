import { requireNativeModule } from "expo-modules-core";

export type PDFSelecionado = {
  uri: string;
  name: string;
  size: number;
};

type Resultado =
  | { canceled: true }
  | { canceled: false; assets: PDFSelecionado[] };

type TipoArquivo =
  | "application/pdf"
  | "image/*"
  | "text/plain";

type PdfEngineModule = {
  converterPDF(
    uri: string,
    formato: "jpg" | "png"
  ): Promise<string[]>;

  selecionarArquivo(
    tipo: TipoArquivo,
    multiple: boolean
  ): Promise<Resultado>;
};

const Native = requireNativeModule<PdfEngineModule>("PdfEngine");

export default {
  converterPDF: (uri: string, formato: "jpg" | "png") =>
    Native.converterPDF(uri, formato),

  selecionarPDF: (multiple: boolean) =>
    Native.selecionarArquivo("application/pdf", multiple),

  selecionarImagens: (multiple: boolean) =>
    Native.selecionarArquivo("image/*", multiple),

  selecionarTXT: () =>
    Native.selecionarArquivo("text/plain", false),
};