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
};

export default function TelaPDF({
  titulo,
  subtitulo,
  icone,
  children,
}: TelaProps) {
  return (
    <ImageBackground
      source={require("../assets/images/pdf-background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.cabecalho}>
          <Ionicons name={icone} size={38} color="#DC2626" />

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
  cor = "#DC2626",
  onPress,
}: CardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressionado,
      ]}
    >
      <View
        style={[
          styles.icone,
          { backgroundColor: `${cor}18` },
        ]}
      >
        <Ionicons name={icone} size={30} color={cor} />
      </View>

      <View style={styles.info}>
        <Text style={styles.cardTitulo}>{titulo}</Text>

        <Text style={styles.cardDescricao}>
          {descricao}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={22}
        color="#64748B"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  safe: {
    flex: 1,
  },

  cabecalho: {
    flexShrink: 0,
    alignItems: "center",
    paddingTop: 14,
    paddingBottom: 20,
  },

  titulo: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: "#1E293B",
    marginTop: 4,
    backgroundColor: "transparent",
  },

  subtitulo: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#64748B",
    backgroundColor: "transparent",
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

  conteudo: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    gap: 12,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 88,
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 13,
    gap: 12,
    elevation: 0,
  },

  cardPressionado: {
    opacity: 0.75,
  },

  icone: {
    width: 55,
    height: 55,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },

  info: {
    flex: 1,
    backgroundColor: "transparent",
  },

  cardTitulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#1E293B",
    backgroundColor: "transparent",
  },

  cardDescricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "#64748B",
    marginTop: 3,
    backgroundColor: "transparent",
  },
});