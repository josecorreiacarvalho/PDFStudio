import AsyncStorage from "@react-native-async-storage/async-storage";
import PdfEngine from "../modules/pdf-engine";

const CHAVE_PASTA = "@pdfstudio_pasta_destino";

export const PASTA_PADRAO = "Download/PDFStudio";

export type PastaDestino = {
  uri: string;
  nome: string;
};

export async function obterPastaDestino(): Promise<PastaDestino> {
  const dados = await AsyncStorage.getItem(CHAVE_PASTA);

  if (dados) {
    try {
      const pasta = JSON.parse(dados);

      if (pasta.uri && pasta.nome) {
        return pasta;
      }
    } catch {
      // Utiliza a pasta padrão.
    }
  }

  return {
    uri: PASTA_PADRAO,
    nome: PASTA_PADRAO,
  };
}

export async function definirPastaDestino(pasta: PastaDestino) {
  await AsyncStorage.setItem(
    CHAVE_PASTA,
    JSON.stringify(pasta)
  );
}

export async function escolherPastaDestino() {
  const resultado = await PdfEngine.selecionarPasta();

  if (resultado.canceled) return null;

  await definirPastaDestino(resultado.pasta);

  return resultado.pasta;
}

export async function restaurarPastaPadrao() {
  await AsyncStorage.removeItem(CHAVE_PASTA);

  return obterPastaDestino();
}

export async function salvarNaPastaDestino(
  uri: string,
  nome: string,
  mimeType: string = "application/pdf"
) {
  const pasta = await obterPastaDestino();

  const destino = await PdfEngine.salvarArquivo(
    uri,
    pasta.uri,
    nome,
    mimeType
  );

  return {
    uri: destino,
    pasta: pasta.nome,
    nome,
  };
}