import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import type { PDFExterno } from "./modules/pdf-engine";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Modal,
  Pressable,
  ScrollView,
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
import { ThemeProvider, usePDFTheme, type Cores } from "./theme";

type Documento = {
  uri: string;
  name: string;
  externo?: boolean;
};

function Principal() {
  const { colors, isDark, tema, definirTema } = usePDFTheme();
  const styles = criarEstilos(colors, isDark);
  const [documento, setDocumento] = useState<Documento | null>(null);
  const ocupado = useRef(false);
  const [processando, setProcessando] = useState(false);
  const [pasta, setPasta] = useState("Download/PDFStudio");
  const [resultados, setResultados] = useState<
    { uri: string; nome: string; mime: string; salvo?: string }[]
  >([]);
  const engine = () =>
    require("./modules/pdf-engine")
      .default as typeof import("./modules/pdf-engine").default;
  const servicos = () =>
    require("./services/pdf") as typeof import("./services/pdf");
  const armazenamento = () =>
    require("./services/armazenamento") as typeof import("./services/armazenamento");

  async function executar(acao: () => Promise<void>) {
    if (ocupado.current) return;
    ocupado.current = true;
    setProcessando(true);
    try {
      await acao();
    } catch (erro) {
      setResultados([]);
      AlertaPDF.alert(
        "Erro",
        erro instanceof Error ? erro.message : String(erro),
      );
    } finally {
      ocupado.current = false;
      setProcessando(false);
    }
  }

  function abrirPDF() {
    void executar(async () => {
      const r = await engine().selecionarPDF(false);
      if (!r.canceled && r.assets.length) setDocumento(r.assets[0]);
    });
  }

  function mostrarResultado(uris: string[], mime = "application/pdf") {
    if (!uris.length) throw new Error("Nenhum arquivo foi gerado.");
    setResultados(
      uris.map((uri) => ({
        uri,
        mime,
        nome: (uri.split("/").pop() || "Documento").replace(/^\d{13}-/, ""),
      })),
    );
  }

  type Conversao =
    | "imagens"
    | "txt"
    | "jpg"
    | "png"
    | "pdfword"
    | "word"
    | "excel"
    | "ppt";
  function converter(tipo: Conversao) {
    void executar(async () => {
      const e = engine();
      const p = servicos();
      const r = await (tipo === "imagens"
        ? e.selecionarImagens(true)
        : tipo === "txt"
          ? e.selecionarTXT()
          : tipo === "word"
            ? e.selecionarWord()
            : tipo === "excel"
              ? e.selecionarExcel()
              : tipo === "ppt"
                ? e.selecionarPowerPoint()
                : e.selecionarPDF(false));
      if (r.canceled || !r.assets.length) return;
      const uri = r.assets[0].uri;
      switch (tipo) {
        case "imagens":
          mostrarResultado([
            await p.imagensParaPDF(r.assets.map((a) => a.uri)),
          ]);
          break;
        case "txt":
          mostrarResultado([
            await p.textoParaPDF(await FileSystem.readAsStringAsync(uri)),
          ]);
          break;
        case "jpg":
        case "png":
          mostrarResultado(
            await e.converterPDF(uri, tipo),
            tipo === "jpg" ? "image/jpeg" : "image/png",
          );
          break;
        case "pdfword":
          mostrarResultado(
            [await p.pdfParaWord(uri)],
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          );
          break;
        case "word":
          mostrarResultado([await p.wordParaPDF(uri)]);
          break;
        case "excel":
          mostrarResultado([await p.excelParaPDF(uri)]);
          break;
        case "ppt":
          mostrarResultado([await p.powerPointParaPDF(uri)]);
          break;
      }
    });
  }

  function escolherPasta() {
    void executar(async () => {
      const p = await armazenamento().escolherPastaDestino();
      if (p) setPasta(p.nome);
    });
  }
  function restaurarPasta() {
    void executar(async () => {
      const p = await armazenamento().restaurarPastaPadrao();
      setPasta(p.nome);
    });
  }

  useEffect(() => {
    let ativo = true;
    let inscricao: { remove(): void } | undefined;
    function receber(arquivo: PDFExterno) {
      if (!ativo) return;
      if ("erro" in arquivo) AlertaPDF.alert("Leitor PDF", arquivo.erro);
      else {
        setResultados([]);
        setDigitar(false);
        setDocumento({
          ...arquivo,
          externo: true,
        });
      }
    }
    try {
      const e = engine();
      inscricao = e.ouvirPDFExterno(receber);
      e.receberPDFExterno()
        .then((a) => {
          if (a) receber(a);
        })
        .catch(() => {});
      armazenamento()
        .obterPastaDestino()
        .then((p) => {
          if (ativo) setPasta(p.nome);
        })
        .catch(() => {});
    } catch {
      /* Visualização sem módulo nativo. */
    }
    return () => {
      ativo = false;
      inscricao?.remove();
    };
  }, []);

  const [tela, setTela] = useState<"inicio" | "ajustes">("inicio");
  const [digitar, setDigitar] = useState(false);
  const [texto, setTexto] = useState("");
  function fecharDocumento() {
    if (documento?.externo) {
      void engine()
        .fecharPDFExterno()
        .then(() => {
          setDocumento(null);
        })
        .catch(() => {
          AlertaPDF.alert(
            "Leitor PDF",
            "Não foi possível retornar ao aplicativo anterior.",
          );
        });

      return;
    }

    setDocumento(null);
  }

  useEffect(() => {
    const inscricao = BackHandler.addEventListener("hardwareBackPress", () => {
      if (documento) {
        fecharDocumento();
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

  const Leitor = documento ? require("./Leitor").default : null;

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      {documento && Leitor ? (
        <Leitor
          key={documento.uri}
          uri={documento.uri}
          nome={documento.name}
          onVoltar={fecharDocumento}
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
            onPress={() => converter("imagens")}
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
            onPress={() => converter("txt")}
          />
          <CardPDF
            titulo="PDF para JPG"
            descricao="Converter páginas em imagens JPG"
            icone="image-outline"
            onPress={() => converter("jpg")}
          />
          <CardPDF
            titulo="PDF para PNG"
            descricao="Converter páginas em imagens PNG"
            icone="image-outline"
            onPress={() => converter("png")}
          />
          <CardPDF
            titulo="PDF para Word"
            descricao="Extrair texto para DOCX"
            icone="document-text-outline"
            cor="#60A5FA"
            onPress={() => converter("pdfword")}
          />
          <CardPDF
            titulo="Word para PDF"
            descricao="Converter documentos DOCX"
            icone="document-text-outline"
            cor="#60A5FA"
            onPress={() => converter("word")}
          />
          <CardPDF
            titulo="Excel para PDF"
            descricao="Converter planilhas XLSX"
            icone="grid-outline"
            cor="#4ADE80"
            onPress={() => converter("excel")}
          />
          <CardPDF
            titulo="PowerPoint para PDF"
            descricao="Converter texto de apresentações PPTX"
            icone="easel-outline"
            cor="#FB923C"
            onPress={() => converter("ppt")}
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
            titulo="Tema"
            descricao={
              tema === "claro"
                ? "Claro"
                : tema === "escuro"
                  ? "Escuro"
                  : "Sistema"
            }
            icone="color-palette-outline"
            cor={colors.cyan}
            onPress={() =>
              AlertaPDF.alert(
                "Tema do aplicativo",
                "Escolha a aparência do PDFStudio.",
                [
                  {
                    text: "Claro",
                    onPress: () => {
                      void definirTema("claro").catch(() => {
                          AlertaPDF.alert("Tema", "Não foi possível salvar a preferência.");
                        });
                    },
                  },
                  {
                    text: "Escuro",
                    onPress: () => {
                      void definirTema("escuro").catch(() => {
                          AlertaPDF.alert("Tema", "Não foi possível salvar a preferência.");
                        });
                    },
                  },
                  {
                    text: "Sistema",
                    onPress: () => {
                      void definirTema("sistema").catch(() => {
                          AlertaPDF.alert("Tema", "Não foi possível salvar a preferência.");
                        });
                    },
                  },
                  {
                    text: "Cancelar",
                    style: "cancel",
                  },
                ],
              )
            }
          />
          <CardPDF
            titulo="Pasta de destino"
            descricao={pasta}
            icone="folder-outline"
            onPress={escolherPasta}
          />
          <CardPDF
            titulo="Restaurar pasta padrão"
            descricao="Download/PDFStudio"
            icone="refresh-outline"
            onPress={restaurarPasta}
          />
          <View style={[styles.card, styles.cardSobre]}>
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
          <View style={[styles.card, styles.cardModal]}>
            <Text style={styles.titulo}>Texto para PDF</Text>
            <TextInput
              multiline
              value={texto}
              onChangeText={setTexto}
              placeholder="Digite seu texto"
              placeholderTextColor={colors.secondaryText}
              style={styles.input}
            />
            <Pressable
              style={styles.botao}
              onPress={() => {
                if (!texto.trim()) return;
                setDigitar(false);
                void executar(async () => {
                  mostrarResultado([await servicos().textoParaPDF(texto)]);
                  setTexto("");
                });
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
      <Modal
        visible={resultados.length > 0 && !processando}
        transparent
        animationType="fade"
        onRequestClose={() => setResultados([])}
      >
        <View style={styles.fundo}>
          <View style={[styles.card, styles.cardModal, { maxHeight: "85%", width: "100%" }]}>
            <Text style={styles.titulo}>Conversão concluída</Text>
            <ScrollView
              style={{ width: "100%" }}
              contentContainerStyle={{ gap: 12 }}
            >
              {resultados.map((r, i) => (
                <View key={`${r.uri}-${i}`} style={styles.card}>
                  {r.mime.startsWith("image/") && (
                    <Image
                      source={{ uri: r.uri }}
                      style={{ width: "100%", height: 130 }}
                      resizeMode="contain"
                    />
                  )}
                  <Text style={styles.texto}>{r.nome}</Text>
                  {r.salvo && (
                    <Text style={styles.texto}>Salvo em: {r.salvo}</Text>
                  )}
                  <Pressable
                    style={styles.botao}
                    onPress={() => {
                      if (r.mime === "application/pdf") {
                        setResultados([]);
                        setDocumento({ uri: r.uri, name: r.nome });
                      } else
                        void executar(() =>
                          engine().abrirArquivo(r.uri, r.mime),
                        );
                    }}
                  >
                    <Text style={styles.texto}>Abrir arquivo</Text>
                  </Pressable>
                  <Pressable
                    style={styles.botao}
                    onPress={() =>
                      void executar(async () => {
                        const salvo =
                          await armazenamento().salvarNaPastaDestino(
                            r.uri,
                            r.nome,
                            r.mime,
                          );
                        setResultados((prev) =>
                          prev.map((item) =>
                            item.uri === r.uri
                              ? {
                                  ...item,
                                  salvo: `${salvo.pasta}/${salvo.nome}`,
                                }
                              : item,
                          ),
                        );
                      })
                    }
                  >
                    <Text style={styles.texto}>
                      Salvar na pasta configurada
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.botao}
                    onPress={() =>
                      void executar(async () => {
                        if (!(await Sharing.isAvailableAsync()))
                          throw new Error("Compartilhamento indisponível.");
                        await Sharing.shareAsync(r.uri, {
                          mimeType: r.mime,
                          dialogTitle: "Compartilhar arquivo",
                        });
                      })
                    }
                  >
                    <Text style={styles.texto}>Compartilhar</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
            <Pressable style={styles.botao} onPress={() => setResultados([])}>
              <Text style={styles.texto}>Fechar</Text>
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
        <View style={styles.fundo}>
          <View style={[styles.card, styles.cardModal]}>
            <ActivityIndicator size="large" color={colors.cyan} />
            <Text style={styles.texto}>Aguarde...</Text>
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
      {carregou ? (
        <ThemeProvider>
          <Principal />
        </ThemeProvider>
      ) : (
        <View style={estilosCarregamento.carregando}>
          <StatusBar style="dark" />
          <ActivityIndicator color="#DC2626" />
        </View>
      )}
    </SafeAreaProvider>
  );
}

const estilosCarregamento = StyleSheet.create({
  carregando: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
});

function criarEstilos(colors: Cores, isDark: boolean) {
 return StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: isDark ? "rgba(0,0,0,0.65)" : "rgba(15,23,42,0.35)",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: isDark ? "rgba(23,55,69,0.85)" : colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 6,
    alignItems: "center",
  },
  cardModal: {
    backgroundColor: colors.modal,
  },
  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 19,
    color: colors.text,
    textAlign: "center",
  },
  texto: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: colors.secondaryText,
  },
  input: {
    width: "100%",
    minHeight: 150,
    maxHeight: 280,
    textAlignVertical: "top",
    color: colors.text,
    fontFamily: "Poppins_400Regular",
    backgroundColor: colors.input,
    borderRadius: 14,
    padding: 12,
  },
  botao: {
    width: "100%",
    padding: 13,
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: colors.button,
  },
  logo: {
    width: 150,
    height: 45,
    resizeMode: "contain",
  },
  desenvolvedor: {
    flexDirection: "row",
    minHeight: 160,
    padding: 12,
    gap: 12,
    alignItems: "center",
    borderRadius: 20,
    backgroundColor: isDark ? "rgba(23,55,69,0.85)" : colors.card,
    borderColor: colors.border,
  },
  autor: {
    flex: 1,
    alignItems: "flex-start",
    gap: 4,
  },
  rotuloAutor: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: colors.secondaryText,
  },
  nome: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: colors.text,
  },
  foto: {
    width: 90,
    height: 120,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rubrica: {
    width: 150,
    maxWidth: "100%",
    height: 52,
    marginTop: 4,
    tintColor: colors.text,
  },
  cardSobre: {
  paddingVertical: 20,
  gap: 2,
},
});
}
