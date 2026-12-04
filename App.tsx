import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";
import TelaPDF, { CardPDF } from "./components/TelaPDF";
import AlertaPDFProvider, { AlertaPDF } from "./components/AlertaPDF";

type Documento = { uri: string; name: string };

function Principal() {
  const [documento, setDocumento] = useState<Documento | null>(null);
  const [abrindo, setAbrindo] = useState(false);

  async function abrirPDF() {
    if (abrindo) return;
    setAbrindo(true);
    try {
      const PdfEngine = require("./modules/pdf-engine").default;
      const resultado = await PdfEngine.selecionarPDF(false);
      if (!resultado.canceled && resultado.assets?.length) {
        setDocumento(resultado.assets[0]);
      }
    } catch {
      AlertaPDF.alert(
        "Leitor PDF",
        "A seleção de PDFs pelo Archive requer a versão nativa do PDFStudio. Verifique se o Archive está instalado.",
      );
    } finally {
      setAbrindo(false);
    }
  }

  const [tela, setTela] = useState<"inicio" | "ajustes">("inicio");
  const [digitar, setDigitar] = useState(false);
  const [texto, setTexto] = useState("");

  useEffect(() => {
    const inscricao = BackHandler.addEventListener("hardwareBackPress", () => {
      if (documento) {
        setDocumento(null);
        return true;
      }
      if (tela === "ajustes") {
        setTela("inicio");
        return true;
      }
      return false;
    });
    return () => inscricao.remove();
  }, [tela, documento]);

  function testarFuncao() {
    AlertaPDF.alert(
      "Modo de visualização",
      "Nesta etapa, estamos testando a interface no Expo Go.",
    );
  }

  const Leitor = documento ? require("./Leitor").default : null;

  return (
    <>
      {documento && Leitor ? (
        <Leitor
          uri={documento.uri}
          nome={documento.name}
          onVoltar={() => setDocumento(null)}
        />
      ) : tela === "inicio" ? (
        <TelaPDF
          titulo="Converter PDF"
          subtitulo="Leitor e conversor de documentos"
          icone="document-text-outline"
          onAjustes={() => setTela("ajustes")}
        >
          <CardPDF
            titulo="Ler PDF"
            descricao="Abrir e visualizar documentos"
            icone="book-outline"
            cor="#67E8F9"
            onPress={abrirPDF}
          />
          <CardPDF
            titulo="Imagens para PDF"
            descricao="Converter JPG e PNG"
            icone="images-outline"
            onPress={testarFuncao}
          />
          <CardPDF
            titulo="Texto digitado para PDF"
            descricao="Criar PDF a partir de texto"
            icone="create-outline"
            onPress={() => setDigitar(true)}
          />
          <CardPDF
            titulo="TXT para PDF"
            descricao="Converter arquivo de texto"
            icone="document-outline"
            onPress={testarFuncao}
          />
          <CardPDF
            titulo="PDF para JPG"
            descricao="Converter páginas em imagens JPG"
            icone="image-outline"
            onPress={testarFuncao}
          />
          <CardPDF
            titulo="PDF para PNG"
            descricao="Converter páginas em imagens PNG"
            icone="image-outline"
            onPress={testarFuncao}
          />
          <CardPDF
            titulo="PDF para Word"
            descricao="Extrair texto para DOCX"
            icone="document-text-outline"
            cor="#60A5FA"
            onPress={testarFuncao}
          />
          <CardPDF
            titulo="Word para PDF"
            descricao="Converter documentos DOCX"
            icone="document-text-outline"
            cor="#60A5FA"
            onPress={testarFuncao}
          />
          <CardPDF
            titulo="Excel para PDF"
            descricao="Converter planilhas XLSX"
            icone="grid-outline"
            cor="#4ADE80"
            onPress={testarFuncao}
          />
          <CardPDF
            titulo="PowerPoint para PDF"
            descricao="Converter texto de apresentações PPTX"
            icone="easel-outline"
            cor="#FB923C"
            onPress={testarFuncao}
          />
        </TelaPDF>
      ) : (
        <TelaPDF
          titulo="Ajustes"
          subtitulo="Preferências do PDFStudio"
          icone="settings-outline"
          onVoltar={() => setTela("inicio")}
        >
          <CardPDF
            titulo="Pasta de destino"
            descricao="Download/PDFStudio"
            icone="folder-outline"
            onPress={testarFuncao}
          />
          <CardPDF
            titulo="Restaurar pasta padrão"
            descricao="Download/PDFStudio"
            icone="refresh-outline"
            onPress={testarFuncao}
          />
          <View style={styles.card}>
            <Image
              source={require("./assets/pdf-logo.png")}
              style={styles.logo}
            />
            <Text style={styles.titulo}>PDFStudio</Text>
            <Text style={styles.texto}>Leitor e conversor de PDFs</Text>
            <Text style={styles.texto}>Versão 1.0.0</Text>
          </View>
          <View style={[styles.card, styles.desenvolvedor]}>
            <View style={styles.autor}>
              <Text style={styles.rotuloAutor}>Desenvolvido por</Text>
              <Text style={styles.nome}>José C Carvalho</Text>
              <Text style={styles.rotuloAutor}>Desenvolvedor</Text>
              <Image
                source={require("./assets/rubrica-dark.png")}
                style={styles.rubrica}
                resizeMode="contain"
              />
            </View>
            <Image
              source={require("./assets/foto-jose.png")}
              style={styles.foto}
              resizeMode="cover"
            />
          </View>
        </TelaPDF>
      )}
      <Modal
        visible={digitar}
        transparent
        animationType="fade"
        onRequestClose={() => setDigitar(false)}
      >
        <View style={styles.fundo}>
          <View style={styles.card}>
            <Text style={styles.titulo}>Texto para PDF</Text>
            <TextInput
              multiline
              value={texto}
              onChangeText={setTexto}
              placeholder="Digite seu texto"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />
            <Pressable
              style={styles.botao}
              onPress={() => {
                if (!texto.trim()) return;
                setDigitar(false);
                testarFuncao();
              }}
            >
              <Text style={styles.texto}>Converter</Text>
            </Pressable>
            <Pressable style={styles.botao} onPress={() => setDigitar(false)}>
              <Text style={styles.texto}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <AlertaPDFProvider />
    </>
  );
}

export default function App() {
  const [carregou] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {carregou ? (
        <Principal />
      ) : (
        <View style={styles.carregando}>
          <ActivityIndicator color="#67E8F9" />
        </View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  carregando: {
    flex: 1,
    backgroundColor: "#102A36",
    justifyContent: "center",
    alignItems: "center",
  },
  fundo: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "rgba(23,55,69,0.85)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#345563",
    padding: 14,
    gap: 6,
    alignItems: "center",
  },
  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 19,
    color: "#FFFFFF",
    textAlign: "center",
  },
  texto: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#E2E8F0",
  },
  input: {
    width: "100%",
    minHeight: 150,
    maxHeight: 280,
    textAlignVertical: "top",
    color: "#FFFFFF",
    fontFamily: "Poppins_400Regular",
    backgroundColor: "#102A36",
    borderRadius: 14,
    padding: 12,
  },
  botao: {
    width: "100%",
    padding: 13,
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: "#245263",
  },
  logo: {
    width: 150,
    height: 65,
    resizeMode: "contain",
  },
  desenvolvedor: {
    flexDirection: "row",
    minHeight: 160,
    padding: 12,
    gap: 12,
    alignItems: "center",
    borderRadius: 20,
    backgroundColor: "rgba(23,55,69,0.85)",
    borderColor: "rgba(255,255,255,0.16)",
  },
  autor: {
    flex: 1,
    alignItems: "flex-start",
    gap: 4,
  },
  rotuloAutor: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#94A3B8",
  },
  nome: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
  },
  foto: {
    width: 90,
    height: 120,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#67A9C0",
  },
  rubrica: {
    width: 150,
    maxWidth: "100%",
    height: 52,
    marginTop: 4,
    tintColor: "#E2E8F0",
  },
});
