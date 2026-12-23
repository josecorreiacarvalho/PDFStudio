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
import { usePDFTheme, type Cores } from "../theme";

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
  const { colors, isDark } = usePDFTheme();
  const styles = criarEstilos(colors);

  return (
    <ImageBackground
      source={
        isDark
          ? require("../assets/pdf-fundo-escuro.png")
          : require("../assets/pdf-fundo-claro.png")
      }
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.camada} />

      <SafeAreaView style={styles.safe}>
        <View style={styles.cabecalho}>
          {onVoltar && (
            <Pressable
              style={styles.voltar}
              onPress={onVoltar}
            >
              <Ionicons
                name="arrow-back"
                size={25}
                color={colors.text}
              />
            </Pressable>
          )}

          {onAjustes && (
            <Pressable
              style={styles.ajustes}
              onPress={onAjustes}
            >
              <Ionicons
                name="settings-outline"
                size={26}
                color={colors.text}
              />
            </Pressable>
          )}

          <Ionicons
            name={icone}
            size={48}
            color={colors.accent}
          />

          <Text style={styles.titulo}>{titulo}</Text>

          <Text style={styles.subtitulo}>
            {subtitulo}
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
  cor,
  onPress,
}: CardProps) {
  const { colors, isDark } = usePDFTheme();
  const styles = criarEstilos(colors);

  const corIcone = isDark
    ? cor ?? colors.accent
    : cor === "#67E8F9"
      ? "#0891B2"
      : cor === "#60A5FA"
        ? "#2563EB"
        : cor === "#4ADE80"
          ? "#15803D"
          : cor === "#FB923C"
            ? "#C2410C"
            : cor ?? colors.accent;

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
          { backgroundColor: `${corIcone}25` },
        ]}
      >
        <Ionicons
          name={icone}
          size={29}
          color={corIcone}
        />
      </View>

      <View style={styles.info}>
        <Text style={styles.cardTitulo}>
          {titulo}
        </Text>

        <Text style={styles.cardDescricao}>
          {descricao}
        </Text>
      </View>
    </Pressable>
  );
}

function criarEstilos(colors: Cores) {
  return StyleSheet.create({
    background: {
      flex: 1,
      backgroundColor: colors.background,
    },

    camada: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.overlay,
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
      backgroundColor: colors.iconBox,
      borderWidth: 1,
      borderColor: colors.border,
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
      backgroundColor: colors.iconBox,
      alignItems: "center",
      justifyContent: "center",
    },

    titulo: {
      fontFamily: "Poppins_700Bold",
      fontSize: 28,
      color: colors.text,
      marginTop: 6,
      textAlign: "center",
    },

    subtitulo: {
      fontFamily: "Poppins_400Regular",
      fontSize: 12,
      color: colors.secondaryText,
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
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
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
      color: colors.text,
    },

    cardDescricao: {
      fontFamily: "Poppins_400Regular",
      fontSize: 11,
      color: colors.secondaryText,
      marginTop: 3,
    },
  });
}