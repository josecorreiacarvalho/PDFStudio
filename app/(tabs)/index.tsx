import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type IconName = keyof typeof Ionicons.glyphMap;

type Atalho = {
  titulo: string;
  descricao: string;
  icone: IconName;
  cor: string;
  rota: "/arquivos" | "/converter" | "/ferramentas";
};

const atalhos: Atalho[] = [
  {
    titulo: "Ler PDF",
    descricao: "Abrir documentos",
    icone: "book-outline",
    cor: "#DC2626",
    rota: "/arquivos",
  },
  {
    titulo: "Converter",
    descricao: "Converter arquivos",
    icone: "swap-horizontal-outline",
    cor: "#2563EB",
    rota: "/converter",
  },
  {
    titulo: "Unir PDFs",
    descricao: "Combinar documentos",
    icone: "documents-outline",
    cor: "#059669",
    rota: "/ferramentas",
  },
  {
    titulo: "Dividir PDF",
    descricao: "Separar páginas",
    icone: "cut-outline",
    cor: "#D97706",
    rota: "/ferramentas",
  },
  {
    titulo: "Comprimir",
    descricao: "Reduzir tamanho",
    icone: "contract-outline",
    cor: "#7C3AED",
    rota: "/ferramentas",
  },
  {
    titulo: "Digitalizar",
    descricao: "Escanear documentos",
    icone: "scan-outline",
    cor: "#0891B2",
    rota: "/ferramentas",
  },
];

export default function Inicio() {
  const router = useRouter();

  return (
    <ImageBackground
      source={require("../../assets/images/pdf-background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView
        style={styles.safeArea}
        edges={["top"]}
      >
        <View style={styles.cabecalho}>
          <Image
            source={require("../../assets/images/pdf-logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.subtitulo}>
            Leitor e Conversor de PDFs
          </Text>
        </View>

        <View style={styles.areaRolagem}>
          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.conteudo}
            overScrollMode="never"
            removeClippedSubviews={false}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustContentInsets={false}
          >
            <View style={styles.grade}>
              {atalhos.map((item) => (
                <Pressable
                  key={item.titulo}
                  onPress={() => router.push(item.rota)}
                  style={({ pressed }) => [
                    styles.card,
                    pressed && styles.cardPressionado,
                  ]}
                >
                  <View
                    style={[
                      styles.iconeContainer,
                      {
                        backgroundColor: `${item.cor}15`,
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.icone}
                      size={32}
                      color={item.cor}
                    />
                  </View>

                  <Text style={styles.tituloCard}>
                    {item.titulo}
                  </Text>

                  <Text style={styles.descricaoCard}>
                    {item.descricao}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.recentes}>
              <View style={styles.recentesCabecalho}>
                <Ionicons
                  name="time-outline"
                  size={23}
                  color="#DC2626"
                />

                <Text style={styles.recentesTitulo}>
                  Documentos recentes
                </Text>
              </View>

              <View style={styles.vazio}>
                <Ionicons
                  name="document-text-outline"
                  size={36}
                  color="#94A3B8"
                />

                <Text style={styles.vazioTexto}>
                  Nenhum documento aberto recentemente.
                </Text>
              </View>
            </View>
          </ScrollView>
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
    paddingBottom: 0,
  },

  cabecalho: {
    flexShrink: 0,
    alignItems: "center",
    paddingTop: 40,
    paddingBottom: 14,
    backgroundColor: "transparent",
  },

  logo: {
    width: 200,
    height: 175,
    backgroundColor: "transparent",
  },

  subtitulo: {
    fontFamily: "Poppins_500Medium",
    fontSize: 14,
    color: "#475569",
    textAlign: "center",
    marginTop: 2,
  },

  areaRolagem: {
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
    marginBottom: 0,
    paddingBottom: 0,
  },

  scroll: {
    ...StyleSheet.absoluteFillObject,
  },

  conteudo: {
    paddingHorizontal: 10,
    paddingTop: 25,
    paddingBottom: 0,
  },

  grade: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },

  card: {
    width: "48.5%",
    minHeight: 145,
    backgroundColor: "rgba(255,255,255,0.88)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.45)",
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
    elevation: 0,
  },

  cardPressionado: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  iconeContainer: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },

  tituloCard: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 15,
    color: "#1E293B",
    textAlign: "center",
    backgroundColor: "transparent",
  },

  descricaoCard: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "#64748B",
    textAlign: "center",
    marginTop: 3,
    backgroundColor: "transparent",
  },

  recentes: {
    backgroundColor: "rgba(255,255,255,0.88)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.45)",
    padding: 16,
    marginTop: 12,
    elevation: 4,
  },

  recentesCabecalho: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  recentesTitulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 15,
    color: "#1E293B",
  },

  vazio: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 8,
  },

  vazioTexto: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
  },
});