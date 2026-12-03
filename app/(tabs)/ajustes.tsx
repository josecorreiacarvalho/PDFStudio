import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { Image, StyleSheet, Text, View } from "react-native";
import { AlertaPDF as Alert } from "../../components/AlertaPDF";

import TelaPDF from "../../components/TelaPDF";

export default function Ajustes() {
  return (
    <TelaPDF
      titulo="Ajustes"
      subtitulo="Informações do aplicativo"
      icone="settings-outline"
    >
      <View style={styles.card}>
        <Image
          source={require("../../assets/images/pdf-logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.nome}>PDF Studio</Text>

        <Text style={styles.descricao}>Leitor e Conversor de PDFs</Text>

        <Text style={styles.versao}>
          Versão {Constants.expoConfig?.version ?? "1.0.0"}
        </Text>
      </View>

      <View style={styles.card}>
        <Ionicons name="shield-checkmark-outline" size={35} color="#059669" />

        <Text style={styles.titulo}>Privacidade</Text>

        <Text style={styles.descricao}>
          As ferramentas locais processam seus documentos diretamente no
          dispositivo.
        </Text>
      </View>

      <View style={styles.cardDesenvolvedor}>
        <View style={styles.dadosDesenvolvedor}>
          <Text style={styles.desenvolvido}>Desenvolvido por</Text>

          <Text style={styles.nomeDesenvolvedor}>José C Carvalho</Text>

          <Image
            source={require("../../assets/images/rubrica-dark.png")}
            style={styles.rubrica}
            resizeMode="contain"
          />
        </View>

        <Image
          source={require("../../assets/images/foto-jose.png")}
          style={styles.foto}
          resizeMode="contain"
        />
      </View>
    </TelaPDF>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 14,
    alignItems: "center",
    gap: 6,
    elevation: 0,
  },

  logo: {
    width: 105,
    height: 105,
    backgroundColor: "transparent",
  },

  nome: {
    fontFamily: "Poppins_700Bold",
    fontSize: 19,
    color: "#1E293B",
    backgroundColor: "transparent",
  },

  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#1E293B",
    backgroundColor: "transparent",
  },

  descricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    backgroundColor: "transparent",
  },

  versao: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#DC2626",
    marginTop: 5,
    backgroundColor: "transparent",
  },

  cardDesenvolvedor: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 16,
    gap: 12,
    elevation: 0,
    marginTop: 0,
  },

  dadosDesenvolvedor: {
    flex: 1,
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 3,
  },

  desenvolvido: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#64748B",
    backgroundColor: "transparent",
  },

  nomeDesenvolvedor: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    color: "#1E293B",
    backgroundColor: "transparent",
  },

  rubrica: {
    width: 160,
    height: 50,
    tintColor: "#000000",
    opacity: 1,
    backgroundColor: "transparent",
  },

foto: {
  width: 110,
  height: 145,
  borderRadius: 20,
  borderWidth: 2,
  borderColor: "#FFFFFF",
  backgroundColor: "#000000",
},
});
