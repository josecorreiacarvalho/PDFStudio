import { requireNativeModule } from "expo-modules-core";

export type PDFSelecionado = {
  uri: string;
  name: string;
  size: number;
};

type Resultado = 
  | { canceled: true }
  | { canceled: false; assets: PDFSelecionado[] };

type PdfEngineModule = {
  selecionarPDF(multiple: boolean): Promise<Resultado>;
};

export default requireNativeModule<PdfEngineModule>("PdfEngine");