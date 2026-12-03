import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import { useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import TelaPDF, {
  CardPDF,
} from "../../components/TelaPDF";

import {
  imagensParaPDF,
  textoParaPDF,
} from "../../services/pdf";

export default function Converter() {
  const [processando, setProcessando] = useState(false);
  const [modalTexto, setModalTexto] = useState(false);
  const [texto, setTexto] = useState("");

  async function compartilhar(uri: string) {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Salvar ou compartilhar PDF",
      });
    } else {
      Alert.alert("PDF criado", uri);
    }
  }

  async function converterImagens() {
    if (processando) return;

    try {
      const resultado =
        await DocumentPicker.getDocumentAsync({
          type: ["image/jpeg", "image/png"],
          multiple: true,
          copyToCacheDirectory: true,
        });

      if (resultado.canceled) return;

      setProcessando(true);

      const uri = await imagensParaPDF(
        resultado.assets.map((item) => item.uri)
      );

      await compartilhar(uri);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function converterTXT() {
    if (processando) return;

    try {
      const resultado =
        await DocumentPicker.getDocumentAsync({
          type: "text/plain",
          copyToCacheDirectory: true,
        });

      if (resultado.canceled) return;

      setProcessando(true);

      const conteudo = await FileSystem.readAsStringAsync(
        resultado.assets[0].uri
      );

      const uri = await textoParaPDF(conteudo);

      await compartilhar(uri);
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

      await compartilhar(uri);

      setTexto("");
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  function pendente() {
    Alert.alert(
      "Conversão",
      "Esta conversão ainda precisa do módulo nativo."
    );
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
        descricao="Módulo pendente"
        icone="image-outline"
        cor="#D97706"
        onPress={pendente}
      />

      <CardPDF
        titulo="PDF para PNG"
        descricao="Módulo pendente"
        icone="image-outline"
        cor="#0891B2"
        onPress={pendente}
      />

      <CardPDF
        titulo="PDF para Word"
        descricao="Módulo pendente"
        icone="document-outline"
        cor="#2563EB"
        onPress={pendente}
      />

      <CardPDF
        titulo="Word para PDF"
        descricao="Módulo pendente"
        icone="document-text-outline"
        cor="#2563EB"
        onPress={pendente}
      />

      <CardPDF
        titulo="Excel para PDF"
        descricao="Módulo pendente"
        icone="grid-outline"
        cor="#059669"
        onPress={pendente}
      />

      <CardPDF
        titulo="PowerPoint para PDF"
        descricao="Módulo pendente"
        icone="easel-outline"
        cor="#EA580C"
        onPress={pendente}
      />

      <Modal
        visible={modalTexto}
        transparent
        animationType="fade"
        onRequestClose={() => setModalTexto(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.titulo}>
              Texto para PDF
            </Text>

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
                <Text style={styles.cancelarTexto}>
                  Cancelar
                </Text>
              </Pressable>

              <Pressable
                style={styles.botao}
                onPress={converterTextoDigitado}
              >
                <Text style={styles.botaoTexto}>
                  Converter
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={processando} transparent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <ActivityIndicator
              size="large"
              color="#DC2626"
            />

            <Text style={styles.titulo}>
              Convertendo arquivo...
            </Text>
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
    backgroundColor: "rgba(255,255,255,0.97)",
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },

  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    color: "#1E293B",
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
  },

  acoes: {
    flexDirection: "row",
    gap: 10,
  },

  cancelar: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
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

  botaoTexto: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    textAlign: "center",
  },
});