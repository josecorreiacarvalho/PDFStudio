import { Ionicons } from "@expo/vector-icons";
import { ReactNode } from "react";
import {
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Icone = keyof typeof Ionicons.glyphMap;

type TelaProps = {
  titulo: string;
  subtitulo: string;
  icone: Icone;
  children: ReactNode;
  onAjustes?: () => void;
  onVoltar?: () => void;
};

export default function TelaPDF({
  titulo,
  subtitulo,
  icone,
  children,
  onAjustes,
  onVoltar,
}: TelaProps) {
  return (
    <ImageBackground
      source={require("../assets/pdf-background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.camada} />

      <SafeAreaView style={styles.safe}>
        <View style={styles.cabecalho}>
          {onVoltar && (
            <Pressable style={styles.voltar} onPress={onVoltar}>
              <Ionicons name="arrow-back" size={25} color="#FFFFFF" />
            </Pressable>
          )}

          {onAjustes && (
            <Pressable style={styles.ajustes} onPress={onAjustes}>
              <Ionicons name="settings-outline" size={26} color="#FFFFFF" />
            </Pressable>
          )}

          <Ionicons name={icone} size={48} color="#F87171" />

          <Text style={styles.titulo}>{titulo}</Text>

          <Text style={styles.subtitulo}>{subtitulo}</Text>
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
            {children}
          </ScrollView>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

type CardProps = {
  titulo: string;
  descricao: string;
  icone: Icone;
  cor?: string;
  onPress: () => void;
};

export function CardPDF({
  titulo,
  descricao,
  icone,
  cor = "#F87171",
  onPress,
}: CardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressionado]}
    >
      <View style={[styles.icone, { backgroundColor: `${cor}25` }]}>
        <Ionicons name={icone} size={29} color={cor} />
      </View>

      <View style={styles.info}>
        <Text style={styles.cardTitulo}>{titulo}</Text>

        <Text style={styles.cardDescricao}>{descricao}</Text>
      </View>

      <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#102A36",
  },

  camada: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(8,28,40,0.10)",
  },

  safe: {
    flex: 1,
  },

  cabecalho: {
    flexShrink: 0,
    alignItems: "center",
    marginTop: 25,
    paddingTop: 10,
    paddingBottom: 49,
    paddingHorizontal: 55,
  },

  ajustes: {
    position: "absolute",
    right: 14,
    top: 14,
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },

  voltar: {
    position: "absolute",
    left: 14,
    top: 14,
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  titulo: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: "#FFFFFF",
    marginTop: 6,
    textAlign: "center",
  },

  subtitulo: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#CBD5E1",
    textAlign: "center",
  },

  areaRolagem: {
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
    marginTop: 0,
  },

  scroll: {
    flex: 1,
  },

  conteudo: {
    paddingHorizontal: 14,
    paddingBottom: 16,
    gap: 10,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 78,
    backgroundColor: "rgba(255,255,255,0.09)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    padding: 12,
    gap: 12,
  },

  cardPressionado: {
    opacity: 0.7,
  },

  icone: {
    width: 50,
    height: 50,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },

  info: {
    flex: 1,
  },

  cardTitulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#F8FAFC",
  },

  cardDescricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "#CBD5E1",
    marginTop: 3,
  },
});
