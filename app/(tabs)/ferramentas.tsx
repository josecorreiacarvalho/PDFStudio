import * as ImagePicker from "expo-image-picker";
import PdfEngine from "../../modules/pdf-engine";
import * as Sharing from "expo-sharing";
import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { salvarNaPastaDestino } from "../../services/armazenamento";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AlertaPDF as Alert } from "../../components/AlertaPDF";
import TelaPDF, { CardPDF } from "../../components/TelaPDF";
import {
  imagensParaPDF,
  unirPDFs,
  extrairPaginas,
  carregarPDF,
  salvarPDF,
  dividirPDF,
  excluirPaginas,
  contarPaginas,
  reorganizarPaginas,
  adicionarMarcaDagua,
  comprimirPDF,
} from "../../services/pdf";
import { degrees } from "pdf-lib";

type Operacao =
  | "extrair"
  | "dividir"
  | "excluir"
  | "reorganizar"
  | "marcaDagua";

export default function Ferramentas() {
  const router = useRouter();
  const retornarResultados = useRef(false);
  const [processando, setProcessando] = useState(false);
  const [modal, setModal] = useState(false);
  const [operacao, setOperacao] = useState<Operacao>("extrair");

  const [arquivo, setArquivo] = useState("");
  const [inicio, setInicio] = useState("1");
  const [fim, setFim] = useState("1");
  const [total, setTotal] = useState(0);
  const [quantidade, setQuantidade] = useState("1");
  const [ordem, setOrdem] = useState<number[]>([]);
  const [marcaDagua, setMarcaDagua] = useState("");

  const [selecionadas, setSelecionadas] = useState<number[]>([]);

  const [resultados, setResultados] = useState<string[]>([]);

  const [modalResultados, setModalResultados] = useState(false);

  useFocusEffect(useCallback(() => {
    if (retornarResultados.current) {
      retornarResultados.current = false;
      setModalResultados(true);
    }
  }, []));

  async function compartilhar(uri: string) {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: "Compartilhar PDF",
        });
      } else {
        Alert.alert("Aviso", "Compartilhamento indisponível.");
      }
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    }
  }

  async function salvarArquivo(uri: string, nome: string, voltar?: () => void) {
    try {
      const resultado = await salvarNaPastaDestino(uri, nome, "application/pdf");
      Alert.alert("Arquivo salvo", `${resultado.nome}\n\nPasta: ${resultado.pasta}`, [{ text: "OK", onPress: voltar }]);
    } catch (erro) {
      Alert.alert("Erro ao salvar", String(erro), [{ text: "OK", onPress: voltar }]);
    }
  }

  function exibirResultado(
    uri: string,
    titulo = "PDF criado",
    detalhes = "",
    voltar?: () => void
  ) {
    const nome = (uri.split("/").pop() || "Documento.pdf")
      .replace(/^\d{13}-/, "");

    Alert.alert(
      titulo,
      `${nome}\n\n${detalhes ? detalhes + "\n\n" : ""}O que deseja fazer com o arquivo?`,
      [
        {
          text: "Abrir arquivo",
          onPress: () => {
            retornarResultados.current = !!voltar;
            router.push({ pathname: "/leitor", params: { uri, nome } });
          },
        },
        {
          text: "Salvar na pasta configurada",
          onPress: () => salvarArquivo(uri, nome, voltar),
        },
        {
          text: "Compartilhar",
          onPress: async () => { await compartilhar(uri); voltar?.(); },
        },
        {
          text: "Fechar",
          style: "cancel",
          onPress: voltar,
        },
      ]
    );
  }

  async function selecionarPDF(multiple = false) {
    return PdfEngine.selecionarPDF(multiple);
  }

  async function unir() {
    if (processando) return;

    try {
      const resultado = await selecionarPDF(true);

      if (resultado.canceled) return;

      if (resultado.assets.length < 2) {
        Alert.alert("Unir PDFs", "Selecione pelo menos dois documentos.");
        return;
      }

      setProcessando(true);

      const uri = await unirPDFs(resultado.assets.map((item) => item.uri));

      setProcessando(false);

      exibirResultado(uri);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function selecionarOperacao(tipo: Operacao) {
    if (processando) return;

    try {
      const resultado = await selecionarPDF();

      if (resultado.canceled) return;

      setProcessando(true);

      const uri = resultado.assets[0].uri;
      const paginas = await contarPaginas(uri);

      setArquivo(uri);
      setTotal(paginas);
      setInicio("1");
      setFim(String(paginas));
      setQuantidade("1");
      setSelecionadas([]);
      setOrdem(Array.from({ length: paginas }, (_, i) => i + 1));
      setMarcaDagua("");
      setOperacao(tipo);
      setProcessando(false);
      setModal(true);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  function alternarPagina(pagina: number) {
    setSelecionadas((atuais) =>
      atuais.includes(pagina)
        ? atuais.filter((item) => item !== pagina)
        : [...atuais, pagina],
    );
  }

  function moverPagina(indice: number, direcao: number) {
    setOrdem((atual) => {
      const destino = indice + direcao;
      if (destino < 0 || destino >= atual.length) return atual;
      const nova = [...atual];
      [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
      return nova;
    });
  }

  async function executarOperacao() {
    if (processando) return;

    const primeira = Number(inicio);
    const ultima = Number(fim);
    const porArquivo = Number(quantidade);

    if (operacao === "extrair") {
      if (
        !Number.isInteger(primeira) ||
        !Number.isInteger(ultima) ||
        primeira < 1 ||
        ultima < primeira ||
        ultima > total
      ) {
        Alert.alert("Aviso", "Intervalo de páginas inválido.");
        return;
      }
    }

    if (operacao === "dividir") {
      if (
        !Number.isInteger(porArquivo) ||
        porArquivo < 1 ||
        porArquivo > total
      ) {
        Alert.alert("Aviso", "Quantidade de páginas inválida.");
        return;
      }
    }

    if (operacao === "excluir") {
      if (selecionadas.length === 0) {
        Alert.alert("Aviso", "Selecione as páginas que deseja excluir.");
        return;
      }

      if (selecionadas.length >= total) {
        Alert.alert("Aviso", "Mantenha pelo menos uma página no PDF.");
        return;
      }
    }

    if (operacao === "marcaDagua" && !marcaDagua.trim()) {
      Alert.alert("Aviso", "Digite a marca-d'água.");
      return;
    }

    setModal(false);
    setProcessando(true);

    try {
      if (operacao === "reorganizar") {
        const uri = await reorganizarPaginas(arquivo, ordem);
        setProcessando(false);
        exibirResultado(uri);
      }

      if (operacao === "marcaDagua") {
        const uri = await adicionarMarcaDagua(arquivo, marcaDagua.trim());
        setProcessando(false);
        exibirResultado(uri);
      }

      if (operacao === "extrair") {
        const uri = await extrairPaginas(arquivo, primeira, ultima);

        setProcessando(false);
        exibirResultado(uri);
      }

      if (operacao === "dividir") {
        const arquivos = await dividirPDF(arquivo, porArquivo);

        setResultados(arquivos);
        setProcessando(false);
        setModalResultados(true);
      }

      if (operacao === "excluir") {
        const uri = await excluirPaginas(arquivo, selecionadas);

        setProcessando(false);
        exibirResultado(uri);
      }
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function girar() {
    if (processando) return;

    try {
      const resultado = await selecionarPDF();

      if (resultado.canceled) return;

      setProcessando(true);

      const documento = await carregarPDF(resultado.assets[0].uri);

      documento.getPages().forEach((pagina) => {
        pagina.setRotation(degrees((pagina.getRotation().angle + 90) % 360));
      });

      const uri = await salvarPDF(documento, "PDF-girado");

      setProcessando(false);

      exibirResultado(uri);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function comprimir() {
    if (processando) return;

    try {
      const resultado = await selecionarPDF();

      if (resultado.canceled) return;

      setProcessando(true);

      const pdf = await comprimirPDF(resultado.assets[0].uri);

      setProcessando(false);

      if (pdf.reducao === 0) {
        Alert.alert(
          "Comprimir PDF",
          "Não foi possível reduzir mais o tamanho deste PDF.",
        );
        return;
      }

      const formatar = (bytes: number) =>
        bytes >= 1048576
          ? `${(bytes / 1048576).toFixed(2)} MB`
          : `${(bytes / 1024).toFixed(2)} KB`;

      exibirResultado(
        pdf.uri,
        "PDF comprimido",
        `Original: ${formatar(pdf.antes)}\n` +
          `Comprimido: ${formatar(pdf.depois)}\n` +
          `Redução: ${pdf.reducao.toFixed(1)}%`
      );
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    } finally {
      setProcessando(false);
    }
  }

  async function digitalizar() {
    if (processando) return;
    try {
      const permissao = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissao.granted) {
        Alert.alert(
          "Câmera",
          "Permita o acesso à câmera nas configurações do Android.",
        );
        return;
      }
      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 1,
        allowsEditing: true,
      });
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

  function pendente() {
    Alert.alert("Ferramenta", "Esta ferramenta ainda será implementada.");
  }

  const tituloOperacao = {
    extrair: "Extrair páginas",
    dividir: "Dividir PDF",
    excluir: "Excluir páginas",
    reorganizar: "Reorganizar páginas",
    marcaDagua: "Marca-d'água",
  }[operacao];

  return (
    <TelaPDF
      titulo="Ferramentas"
      subtitulo="Edite e organize seus PDFs"
      icone="construct-outline"
    >
      <CardPDF
        titulo="Unir PDFs"
        descricao="Combine vários documentos"
        icone="documents-outline"
        cor="#059669"
        onPress={unir}
      />

      <CardPDF
        titulo="Extrair páginas"
        descricao="Crie um PDF com páginas selecionadas"
        icone="cut-outline"
        cor="#D97706"
        onPress={() => selecionarOperacao("extrair")}
      />

      <CardPDF
        titulo="Girar páginas"
        descricao="Girar todas as páginas em 90 graus"
        icone="refresh-outline"
        cor="#0891B2"
        onPress={girar}
      />

      <CardPDF
        titulo="Dividir PDF"
        descricao="Separe um PDF em vários documentos"
        icone="cut-outline"
        cor="#EA580C"
        onPress={() => selecionarOperacao("dividir")}
      />

      <CardPDF
        titulo="Comprimir PDF"
        descricao="Reduza o tamanho do documento"
        icone="contract-outline"
        cor="#7C3AED"
        onPress={comprimir}
      />

      <CardPDF
        titulo="Reorganizar páginas"
        descricao="Altere a ordem das páginas"
        icone="reorder-four-outline"
        cor="#2563EB"
        onPress={() => selecionarOperacao("reorganizar")}
      />

      <CardPDF
        titulo="Excluir páginas"
        descricao="Remova páginas indesejadas"
        icone="trash-outline"
        cor="#DC2626"
        onPress={() => selecionarOperacao("excluir")}
      />

      <CardPDF
        titulo="Assinar PDF"
        descricao="Desenhe ou importe sua assinatura"
        icone="pencil-outline"
        cor="#475569"
        onPress={() => router.push("/assinar")}
      />

      <CardPDF
        titulo="Marca-d'água"
        descricao="Adicione texto sobre as páginas"
        icone="water-outline"
        cor="#0891B2"
        onPress={() => selecionarOperacao("marcaDagua")}
      />

      <CardPDF
        titulo="Proteger PDF"
        descricao="Implementação pendente"
        icone="lock-closed-outline"
        cor="#059669"
        onPress={pendente}
      />

      <CardPDF
        titulo="Remover senha"
        descricao="Implementação pendente"
        icone="lock-open-outline"
        cor="#D97706"
        onPress={pendente}
      />

      <CardPDF
        titulo="Digitalizar"
        descricao="Fotografe um documento e gere um PDF"
        icone="scan-outline"
        cor="#2563EB"
        onPress={digitalizar}
      />

      <Modal
        visible={modal}
        transparent
        animationType="fade"
        onRequestClose={() => setModal(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.titulo}>{tituloOperacao}</Text>

            <Text style={styles.total}>Total de páginas: {total}</Text>

            {operacao === "extrair" && (
              <>
                <Text style={styles.texto}>Página inicial</Text>

                <TextInput
                  value={inicio}
                  onChangeText={setInicio}
                  keyboardType="number-pad"
                  style={styles.input}
                />

                <Text style={styles.texto}>Página final</Text>

                <TextInput
                  value={fim}
                  onChangeText={setFim}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </>
            )}

            {operacao === "dividir" && (
              <>
                <Text style={styles.texto}>Páginas por arquivo</Text>

                <TextInput
                  value={quantidade}
                  onChangeText={setQuantidade}
                  keyboardType="number-pad"
                  style={styles.input}
                />

                <Text style={styles.descricao}>
                  Digite 1 para criar um PDF separado para cada página.
                </Text>

                {Number.isInteger(Number(quantidade)) &&
                  Number(quantidade) > 0 &&
                  Number(quantidade) <= total && (
                    <Text style={styles.total}>
                      Arquivos gerados: {Math.ceil(total / Number(quantidade))}
                    </Text>
                  )}
              </>
            )}

            {operacao === "excluir" && (
              <>
                <Text style={styles.texto}>
                  Toque nas páginas que deseja excluir.
                </Text>

                <ScrollView
                  style={styles.listaPaginas}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.grade}>
                    {Array.from({ length: total }, (_, i) => i + 1).map(
                      (pagina) => {
                        const marcada = selecionadas.includes(pagina);

                        return (
                          <Pressable
                            key={pagina}
                            onPress={() => alternarPagina(pagina)}
                            style={[
                              styles.pagina,
                              marcada && styles.paginaMarcada,
                            ]}
                          >
                            <Text
                              style={[
                                styles.numeroPagina,
                                marcada && styles.numeroMarcado,
                              ]}
                            >
                              {pagina}
                            </Text>
                          </Pressable>
                        );
                      },
                    )}
                  </View>
                </ScrollView>

                <Text style={styles.total}>
                  Selecionadas: {selecionadas.length}
                </Text>

                <Text style={styles.descricao}>
                  O documento original será preservado.
                </Text>
              </>
            )}

            {operacao === "reorganizar" && (
              <>
                <Text style={styles.texto}>
                  Use as setas para alterar a ordem.
                </Text>
                <ScrollView style={styles.listaPaginas}>
                  {ordem.map((pagina, indice) => (
                    <View key={pagina} style={styles.linhaOrdem}>
                      <Text style={styles.texto}>Página {pagina}</Text>
                      <View style={styles.setas}>
                        <Pressable
                          style={[
                            styles.seta,
                            indice === 0 && { opacity: 0.35 },
                          ]}
                          disabled={indice === 0}
                          onPress={() => moverPagina(indice, -1)}
                          accessibilityLabel="Mover página para cima"
                        >
                          <Text style={styles.setaTexto}>↑</Text>
                        </Pressable>
                        <Pressable
                          style={[
                            styles.seta,
                            indice === ordem.length - 1 && { opacity: 0.35 },
                          ]}
                          disabled={indice === ordem.length - 1}
                          onPress={() => moverPagina(indice, 1)}
                          accessibilityLabel="Mover página para baixo"
                        >
                          <Text style={styles.setaTexto}>↓</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </>
            )}

            {operacao === "marcaDagua" && (
              <>
                <Text style={styles.texto}>Texto da marca-d'água</Text>
                <TextInput
                  value={marcaDagua}
                  onChangeText={setMarcaDagua}
                  placeholder="Ex.: CONFIDENCIAL"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                  maxLength={100}
                />
                <Text style={styles.descricao}>
                  Aplicada diagonalmente em todas as páginas.
                </Text>
              </>
            )}

            <View style={styles.acoes}>
              <Pressable
                style={styles.cancelar}
                onPress={() => setModal(false)}
              >
                <Text style={styles.texto}>Cancelar</Text>
              </Pressable>

              <Pressable style={styles.botao} onPress={executarOperacao}>
                <Text style={styles.botaoTexto}>
                  {
                    {
                      extrair: "Extrair",
                      dividir: "Dividir",
                      excluir: "Excluir",
                      reorganizar: "Salvar",
                      marcaDagua: "Aplicar",
                    }[operacao]
                  }
                </Text>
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
            <Text style={styles.titulo}>PDF dividido</Text>

            <Text style={styles.total}>
              {resultados.length} arquivos criados
            </Text>

            <ScrollView
              style={styles.listaResultados}
              showsVerticalScrollIndicator={false}
            >
              {resultados.map((uri, index) => (
                <Pressable
                  key={uri}
                  style={styles.resultado}
                  onPress={() => {
                    setModalResultados(false);
                    exibirResultado(uri, "PDF dividido", "", () => setModalResultados(true));
                  }}
                >
                  <Text style={styles.resultadoNome}>
                    {uri.split("/").pop()?.replace(/^\d+-/, "") ??
                      `Documento ${index + 1}.pdf`}
                  </Text>

                  <Text style={styles.compartilhar}>Opções do arquivo</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              style={styles.botao}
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

            <Text style={styles.titulo}>Processando PDF...</Text>
          </View>
        </View>
      </Modal>
    </TelaPDF>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.25)",
    justifyContent: "center",
    padding: 22,
  },

  modal: {
    backgroundColor: "rgba(241,245,249,0.98)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 20,
    gap: 12,
    maxHeight: "85%",
    elevation: 0,
  },

  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    color: "#1E293B",
    textAlign: "center",
  },

  total: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: "#475569",
    textAlign: "center",
  },

  texto: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: "#475569",
  },

  descricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#64748B",
  },

  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 14,
    padding: 12,
    backgroundColor: "rgba(255,255,255,0.65)",
    fontFamily: "Poppins_400Regular",
    color: "#1E293B",
  },

  linhaOrdem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(226,232,240,0.65)",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
  },
  setas: { flexDirection: "row", gap: 8 },
  seta: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  setaTexto: {
    fontSize: 22,
    color: "#2563EB",
    fontFamily: "Poppins_600SemiBold",
  },

  listaPaginas: {
    maxHeight: 280,
    flexGrow: 0,
  },

  grade: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  pagina: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "rgba(226,232,240,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },

  paginaMarcada: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },

  numeroPagina: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#334155",
  },

  numeroMarcado: {
    color: "#FFFFFF",
  },

  listaResultados: {
    maxHeight: 320,
    flexGrow: 0,
  },

  resultado: {
    backgroundColor: "rgba(226,232,240,0.65)",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    gap: 4,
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
    marginTop: 8,
  },

  cancelar: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    backgroundColor: "#E2E8F0",
    borderRadius: 14,
  },

  botao: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    backgroundColor: "#DC2626",
    borderRadius: 14,
  },

  botaoTexto: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
  },
});
