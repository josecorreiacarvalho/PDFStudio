import { Ionicons } from "@expo/vector-icons";
import PdfEngine from "../../modules/pdf-engine";
import * as Sharing from "expo-sharing";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as FileSystem from "expo-file-system/legacy";
import { AlertaPDF as Alert } from "../../components/AlertaPDF";

type ArquivoPDF = {
  id: string;
  nome: string;
  uri: string;
  tamanho: number;
  data: number;
};

const CHAVE = "@pdfstudio_arquivos";

export default function Arquivos() {
  const [arquivos, setArquivos] = useState<ArquivoPDF[]>([]);
  const router = useRouter();
  const [alturaLista, setAlturaLista] = useState(0);

  const espacoCard = 12;
  const margemInferior = 10;
  const alturaDisponivel = Math.max(0, alturaLista - margemInferior);
  const quantidadeVisivel = Math.max(1, Math.floor((alturaDisponivel + espacoCard) / (104 + espacoCard)));
  const alturaCard = alturaLista > 0
    ? Math.max(104, (alturaDisponivel - (quantidadeVisivel - 1) * espacoCard) / quantidadeVisivel)
    : 104;

  useEffect(() => {
    carregarArquivos();
  }, []);

  async function carregarArquivos() {
    try {
      const dados = await AsyncStorage.getItem(CHAVE);

      if (dados) {
        setArquivos(JSON.parse(dados));
      }
    } catch {
      Alert.alert("Erro", "Não foi possível carregar os arquivos.");
    }
  }

  async function salvarArquivos(lista: ArquivoPDF[]) {
    await AsyncStorage.setItem(CHAVE, JSON.stringify(lista));
    setArquivos(lista);
  }

  async function selecionarPDF() {
    try {
      const resultado = await PdfEngine.selecionarPDF(true);

      if (resultado.canceled) return;

      const pasta = FileSystem.documentDirectory + "PDFStudio/Arquivos/";

      await FileSystem.makeDirectoryAsync(pasta, {
        intermediates: true,
      });

      const novos: ArquivoPDF[] = [];

      for (const arquivo of resultado.assets) {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

        const destino = pasta + id + ".pdf";

        await FileSystem.copyAsync({
          from: arquivo.uri,
          to: destino,
        });

        novos.push({
          id,
          nome: arquivo.name,
          uri: destino,
          tamanho: arquivo.size ?? 0,
          data: Date.now(),
        });
      }

      await salvarArquivos([...novos, ...arquivos]);
    } catch (erro) {
      console.error("Erro Archive:", erro);
      Alert.alert("Erro", String(erro));
    }
  }

  async function compartilhar(arquivo: ArquivoPDF) {
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Aviso", "Compartilhamento indisponível.");
        return;
      }

      await Sharing.shareAsync(arquivo.uri, {
        mimeType: "application/pdf",
        dialogTitle: "Compartilhar PDF",
      });
    } catch {
      Alert.alert("Erro", "Não foi possível compartilhar o PDF.");
    }
  }

  function remover(arquivo: ArquivoPDF) {
    Alert.alert(
      "Remover arquivo",
      `Deseja remover "${arquivo.nome}" da lista?`,
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Remover",
          style: "destructive",
          onPress: async () => {
            try {
              await salvarArquivos(
                arquivos.filter((item) => item.id !== arquivo.id),
              );
            } catch {
              Alert.alert("Erro", "Não foi possível remover o arquivo.");
            }
          },
        },
      ],
    );
  }

  function formatarTamanho(bytes: number) {
    if (!bytes) return "Tamanho desconhecido";

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  return (
    <ImageBackground
      source={require("../../assets/images/pdf-background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.cabecalho}>
          <Ionicons name="folder-open-outline" size={38} color="#DC2626" />

          <Text style={styles.titulo}>Arquivos</Text>

          <Text style={styles.subtitulo}>Seus documentos PDF</Text>
        </View>

        <View style={styles.conteudo}>
          <Pressable style={styles.botaoAdicionar} onPress={selecionarPDF}>
            <Ionicons name="add-circle-outline" size={26} color="#FFFFFF" />

            <Text style={styles.botaoTexto}>Adicionar PDF</Text>
          </Pressable>

          <Text style={styles.contador}>
            {arquivos.length}{" "}
            {arquivos.length === 1 ? "documento" : "documentos"}
          </Text>

          <View
            style={styles.areaRolagem}
            onLayout={(event) =>
              setAlturaLista(event.nativeEvent.layout.height)
            }
          >
            <ScrollView
              style={styles.scroll}
              snapToInterval={alturaCard + espacoCard}
              snapToAlignment="start"
              decelerationRate="fast"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              contentContainerStyle={styles.lista}
              contentInsetAdjustmentBehavior="never"
              automaticallyAdjustContentInsets={false}
            >
              {arquivos.length === 0 ? (
                <View style={styles.vazio}>
                  <Ionicons
                    name="documents-outline"
                    size={65}
                    color="#94A3B8"
                  />

                  <Text style={styles.vazioTitulo}>
                    Nenhum documento encontrado
                  </Text>

                  <Text style={styles.vazioTexto}>
                    Adicione seus arquivos PDF para começar.
                  </Text>
                </View>
              ) : (
                arquivos.map((arquivo) => (
                  <View key={arquivo.id} style={[styles.card, { height: alturaCard }]}>
                    <Pressable
                      style={styles.arquivo}
                      onPress={() =>
                        router.push({
                          pathname: "/leitor",
                          params: {
                            uri: arquivo.uri,
                            nome: arquivo.nome,
                          },
                        })
                      }
                    >
                      <View style={styles.iconePDF}>
                        <Ionicons
                          name="document-text"
                          size={35}
                          color="#DC2626"
                        />
                      </View>

                      <View style={styles.informacoes}>
                        <Text style={styles.nome} numberOfLines={2}>
                          {arquivo.nome}
                        </Text>

                        <Text style={styles.detalhes}>
                          {formatarTamanho(arquivo.tamanho)}
                        </Text>

                        <Text style={styles.detalhes}>
                          {new Date(arquivo.data).toLocaleDateString("pt-BR")}
                        </Text>
                      </View>
                    </Pressable>

                    <View style={styles.acoes}>
                      <Pressable
                        style={styles.botaoAcao}
                        onPress={() => compartilhar(arquivo)}
                      >
                        <Ionicons
                          name="share-social-outline"
                          size={23}
                          color="#2563EB"
                        />
                      </Pressable>

                      <Pressable
                        style={styles.botaoAcao}
                        onPress={() => remover(arquivo)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={23}
                          color="#DC2626"
                        />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  safeArea: {
    flex: 1,
  },

  cabecalho: {
    alignItems: "center",
    paddingTop: 14,
    paddingBottom: 16,
  },

  titulo: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: "#1E293B",
    marginTop: 4,
  },

  subtitulo: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#64748B",
  },

  conteudo: {
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
    paddingHorizontal: 14,
  },

  areaRolagem: {
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
  },

  scroll: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },

  botaoAdicionar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DC2626",
    borderRadius: 18,
    height: 54,
    gap: 10,
    elevation: 0,
  },

  botaoTexto: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 15,
    color: "#FFFFFF",
  },

  contador: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#64748B",
    marginTop: 14,
    marginBottom: 10,
    marginLeft: 4,
  },

  lista: {
    paddingBottom: 10,
    gap: 12,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 12,
    elevation: 0,
  },

  arquivo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  iconePDF: {
    width: 58,
    height: 65,
    backgroundColor: "rgba(220,38,38,0.10)",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },

  informacoes: {
    flex: 1,
  },

  nome: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: "#1E293B",
  },

  detalhes: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "#64748B",
    marginTop: 3,
  },

  acoes: {
    gap: 10,
    marginLeft: 8,
  },

  botaoAcao: {
    padding: 5,
  },

  vazio: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    paddingVertical: 38,
    paddingHorizontal: 18,
    gap: 10,
  },

  vazioTitulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#475569",
    textAlign: "center",
  },

  vazioTexto: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
  },
});
