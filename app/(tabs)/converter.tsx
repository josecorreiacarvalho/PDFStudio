import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import PdfEngine from "../../modules/pdf-engine";
import TelaPDF, { CardPDF } from "../../components/TelaPDF";
import {
  imagensParaPDF,
  textoParaPDF,
  wordParaPDF,
  excelParaPDF,
  powerPointParaPDF,
  pdfParaWord,
} from "../../services/pdf";
import { AlertaPDF as Alert } from "../../components/AlertaPDF";
import { useRouter } from "expo-router";
import { salvarNaPastaDestino } from "../../services/armazenamento";

export default function Converter() {
  const router = useRouter();
  const [processando, setProcessando] = useState(false);
  const [modalTexto, setModalTexto] = useState(false);
  const [texto, setTexto] = useState("");

  const [modalResultados, setModalResultados] = useState(false);
  const [resultados, setResultados] = useState<string[]>([]);
  const [formato, setFormato] = useState<"jpg" | "png">("jpg");

  async function compartilhar(
    uri: string,
    mimeType = "application/pdf"
  ) {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType,
          dialogTitle: "Compartilhar arquivo",
        });
      } else {
        Alert.alert(
          "Aviso",
          "Compartilhamento indisponível."
        );
      }
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    }
  }

  async function abrirArquivo(
    uri: string,
    mimeType: string,
    nome: string
  ) {
    try {
      if (mimeType === "application/pdf") {
        router.push({
          pathname: "/leitor",
          params: { uri, nome },
        });
      } else {
        await PdfEngine.abrirArquivo(uri, mimeType);
      }
    } catch (erro) {
      Alert.alert("Erro ao abrir arquivo", String(erro));
    }
  }

  async function salvarArquivo(
    uri: string,
    nome: string,
    mimeType: string
  ) {
    try {
      const resultado = await salvarNaPastaDestino(
        uri,
        nome,
        mimeType
      );

      Alert.alert(
        "Arquivo salvo",
        `${resultado.nome}\n\nPasta: ${resultado.pasta}`,
        [{ text: "OK" }]
      );
    } catch (erro) {
      Alert.alert("Erro ao salvar", String(erro));
    }
  }

  function exibirResultado(
    uri: string,
    mimeType = "application/pdf"
  ) {
    const nome = (uri.split("/").pop() || "Documento.pdf")
      .replace(/^\d{13}-/, "");

    Alert.alert(
      "Conversão concluída",
      `${nome}\n\nO que deseja fazer com o arquivo?`,
      [
        {
          text: "Abrir arquivo",
          onPress: () => abrirArquivo(uri, mimeType, nome),
        },
        {
          text: "Salvar na pasta configurada",
          onPress: () => salvarArquivo(uri, nome, mimeType),
        },
        {
          text: "Compartilhar",
          onPress: () => compartilhar(uri, mimeType),
        },
        {
          text: "Fechar",
          style: "cancel",
        },
      ]
    );
  }

  async function converterImagens() {
    if (processando) return;

    try {
      const resultado = await PdfEngine.selecionarImagens(true);
      if (resultado.canceled) return;

      setProcessando(true);

      const uri = await imagensParaPDF(
        resultado.assets.map((item) => item.uri),
      );

      setProcessando(false);
      exibirResultado(uri);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function converterExcel() {
    if (processando) return;

    try {
      const resultado = await PdfEngine.selecionarExcel();

      if (resultado.canceled) return;

      setProcessando(true);

      const uri = await excelParaPDF(
        resultado.assets[0].uri,
      );

      setProcessando(false);
      exibirResultado(uri);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function converterPowerPoint() {
    if (processando) return;

    try {
      const resultado = await PdfEngine.selecionarPowerPoint();

      if (resultado.canceled) return;

      setProcessando(true);

      const uri = await powerPointParaPDF(
        resultado.assets[0].uri,
      );

      setProcessando(false);
      exibirResultado(uri);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function converterPDFparaWord() {
    if (processando) return;

    try {
      const resultado = await PdfEngine.selecionarPDF(false);

      if (resultado.canceled) return;

      setProcessando(true);

      const uri = await pdfParaWord(
        resultado.assets[0].uri,
      );

      setProcessando(false);

      exibirResultado(
        uri,
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      );
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function converterWord() {
    if (processando) return;

    try {
      const resultado = await PdfEngine.selecionarWord();

      if (resultado.canceled) return;

      setProcessando(true);

      const uri = await wordParaPDF(resultado.assets[0].uri);

      setProcessando(false);
      exibirResultado(uri);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function converterTXT() {
    if (processando) return;

    try {
      const resultado = await PdfEngine.selecionarTXT();

      if (resultado.canceled) return;

      setProcessando(true);

      const conteudo = await FileSystem.readAsStringAsync(
        resultado.assets[0].uri,
      );

      const uri = await textoParaPDF(conteudo);

      setProcessando(false);
      exibirResultado(uri);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function converterTextoDigitado() {
    if (!texto.trim() || processando) return;

    setModalTexto(false);
    setProcessando(true);

    try {
      const uri = await textoParaPDF(texto);

      setProcessando(false);
      exibirResultado(uri);
      setTexto("");
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function converterPDF(tipo: "jpg" | "png") {
    if (processando) return;

    try {
      const resultado = await PdfEngine.selecionarPDF(false);

      if (resultado.canceled) return;

      setProcessando(true);

      const imagens = await PdfEngine.converterPDF(
        resultado.assets[0].uri,
        tipo,
      );

      if (!imagens.length) {
        throw new Error("Nenhuma imagem foi gerada.");
      }

      setFormato(tipo);
      setResultados(imagens);
      setProcessando(false);
      setModalResultados(true);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  function compartilharImagem(uri: string) {
    exibirResultado(uri, formato === "png" ? "image/png" : "image/jpeg");
  }

  return (
    <TelaPDF
      titulo="Converter"
      subtitulo="Transforme seus documentos"
      icone="swap-horizontal-outline"
    >
      <CardPDF
        titulo="Imagens para PDF"
        descricao="Converter JPG e PNG em PDF"
        icone="images-outline"
        cor="#059669"
        onPress={converterImagens}
      />

      <CardPDF
        titulo="Texto para PDF"
        descricao="Criar PDF a partir de texto"
        icone="create-outline"
        cor="#2563EB"
        onPress={() => setModalTexto(true)}
      />

      <CardPDF
        titulo="TXT para PDF"
        descricao="Converter arquivos de texto"
        icone="document-text-outline"
        cor="#64748B"
        onPress={converterTXT}
      />

      <CardPDF
        titulo="PDF para JPG"
        descricao="Transforme páginas em imagens JPG"
        icone="image-outline"
        cor="#D97706"
        onPress={() => converterPDF("jpg")}
      />

      <CardPDF
        titulo="PDF para PNG"
        descricao="Transforme páginas em imagens PNG"
        icone="image-outline"
        cor="#0891B2"
        onPress={() => converterPDF("png")}
      />

      <CardPDF
        titulo="PDF para Word"
        descricao="Converter PDF em texto editável"
        icone="document-outline"
        cor="#2563EB"
        onPress={converterPDFparaWord}
      />

      <CardPDF
        titulo="Word para PDF"
        descricao="Converter documentos DOCX em PDF"
        icone="document-text-outline"
        cor="#2563EB"
        onPress={converterWord}
      />

      <CardPDF
        titulo="Excel para PDF"
        descricao="Converter planilhas em PDF"
        icone="grid-outline"
        cor="#059669"
        onPress={converterExcel}
      />

      <CardPDF
        titulo="PowerPoint para PDF"
        descricao="Converter textos dos slides em PDF"
        icone="easel-outline"
        cor="#EA580C"
        onPress={converterPowerPoint}
      />

      <Modal
        visible={modalTexto}
        transparent
        animationType="fade"
        onRequestClose={() => setModalTexto(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.titulo}>Texto para PDF</Text>

            <TextInput
              multiline
              value={texto}
              onChangeText={setTexto}
              placeholder="Digite ou cole seu texto..."
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />

            <View style={styles.acoes}>
              <Pressable
                style={styles.cancelar}
                onPress={() => setModalTexto(false)}
              >
                <Text style={styles.cancelarTexto}>Cancelar</Text>
              </Pressable>

              <Pressable style={styles.botao} onPress={converterTextoDigitado}>
                <Text style={styles.botaoTexto}>Converter</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={modalResultados}
        transparent
        animationType="fade"
        onRequestClose={() => setModalResultados(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.titulo}>Conversão concluída</Text>

            <Text style={styles.subtitulo}>
              {resultados.length} imagem(ns) em {formato.toUpperCase()}
            </Text>

            <ScrollView
              style={styles.listaResultados}
              showsVerticalScrollIndicator={false}
            >
              {resultados.map((uri, index) => (
                <Pressable
                  key={uri}
                  style={styles.resultado}
                  onPress={() => compartilharImagem(uri)}
                >
                  <Image
                    source={{ uri }}
                    style={styles.miniatura}
                    resizeMode="contain"
                  />

                  <View style={styles.resultadoInfo}>
                    <Text style={styles.resultadoNome}>
                      Página {index + 1}.{formato}
                    </Text>

                    <Text style={styles.compartilhar}>
                      Opções do arquivo
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              style={styles.concluir}
              onPress={() => setModalResultados(false)}
            >
              <Text style={styles.botaoTexto}>Concluir</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={processando}
        transparent
        animationType="fade"
        onRequestClose={() => {}}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <ActivityIndicator size="large" color="#DC2626" />

            <Text style={styles.titulo}>Convertendo arquivo...</Text>
          </View>
        </View>
      </Modal>
    </TelaPDF>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.25)",
    justifyContent: "center",
    padding: 22,
  },

  modal: {
    backgroundColor: "rgba(241,245,249,0.98)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 20,
    gap: 16,
    maxHeight: "85%",
  },

  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    color: "#1E293B",
    textAlign: "center",
  },

  subtitulo: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
  },

  input: {
    minHeight: 180,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 16,
    padding: 12,
    textAlignVertical: "top",
    fontFamily: "Poppins_400Regular",
    color: "#1E293B",
    backgroundColor: "rgba(255,255,255,0.65)",
  },

  listaResultados: {
    maxHeight: 380,
    flexGrow: 0,
  },

  resultado: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(226,232,240,0.65)",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 16,
    padding: 10,
    gap: 12,
    marginBottom: 8,
  },

  miniatura: {
    width: 62,
    height: 82,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },

  resultadoInfo: {
    flex: 1,
    gap: 5,
  },

  resultadoNome: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: "#1E293B",
  },

  compartilhar: {
    fontFamily: "Poppins_500Medium",
    fontSize: 11,
    color: "#DC2626",
  },

  acoes: {
    flexDirection: "row",
    gap: 10,
  },

  cancelar: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#E2E8F0",
  },

  cancelarTexto: {
    fontFamily: "Poppins_500Medium",
    color: "#475569",
    textAlign: "center",
  },

  botao: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#DC2626",
  },

  concluir: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#DC2626",
  },

  botaoTexto: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    textAlign: "center",
  },
});
