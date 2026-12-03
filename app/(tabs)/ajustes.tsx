import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { AlertaPDF as Alert } from "../../components/AlertaPDF";
import TelaPDF from "../../components/TelaPDF";

import {
  obterPastaDestino,
  escolherPastaDestino,
  restaurarPastaPadrao,
  PASTA_PADRAO,
} from "../../services/armazenamento";

export default function Ajustes() {
  const [pasta, setPasta] = useState(PASTA_PADRAO);

  useFocusEffect(
    useCallback(() => {
      obterPastaDestino()
        .then((destino) => setPasta(destino.nome))
        .catch((erro) => Alert.alert("Erro", String(erro)));
    }, [])
  );

  async function alterarPasta() {
    try {
      const destino = await escolherPastaDestino();

      if (destino) {
        setPasta(destino.nome);
        Alert.alert("Pasta configurada", destino.nome);
      }
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    }
  }

  async function restaurarPasta() {
    try {
      const destino = await restaurarPastaPadrao();
      setPasta(destino.nome);
    } catch (erro) {
      Alert.alert("Erro", String(erro));
    }
  }

  return (
    <TelaPDF
      titulo="Ajustes"
      subtitulo="Informações do aplicativo"
      icone="settings-outline"
    >
      <View style={styles.cardApp}>
        <Image
          source={require("../../assets/images/pdf-logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.infoApp}>
          <Text style={styles.nome}>PDF Studio</Text>

          <Text style={styles.descricao}>
            Leitor e Conversor de PDFs
          </Text>

          <Text style={styles.versao}>
            Versão {Constants.expoConfig?.version ?? "1.0.0"}
          </Text>
        </View>
      </View>

      <View style={styles.cardPrivacidade}>
        <Ionicons
          name="shield-checkmark-outline"
          size={32}
          color="#059669"
        />

        <View style={styles.infoPrivacidade}>
          <Text style={styles.titulo}>Privacidade</Text>

          <Text style={styles.descricao}>
            As ferramentas locais processam seus documentos
            diretamente no dispositivo.
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.cabecalhoPasta}>
          <Ionicons
            name="folder-open-outline"
            size={28}
            color="#DC2626"
          />

          <Text style={styles.titulo}>
            Pasta de destino
          </Text>
        </View>

        <Text style={styles.descricaoCentralizada}>
          Local para salvar os arquivos gerados
        </Text>

        <View style={styles.caminhoPasta}>
          <Ionicons
            name="folder-outline"
            size={18}
            color="#64748B"
          />

          <Text style={styles.textoPasta}>
            {pasta}
          </Text>
        </View>

        <View style={styles.acoesPasta}>
          <Pressable
            style={({ pressed }) => [
              styles.botaoPasta,
              pressed && { opacity: 0.65 },
            ]}
            onPress={alterarPasta}
          >
            <Ionicons
              name="folder-open-outline"
              size={18}
              color="#DC2626"
            />

            <Text style={styles.textoBotaoPasta}>
              Escolher / Criar
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.botaoPasta,
              pressed && { opacity: 0.65 },
            ]}
            onPress={restaurarPasta}
          >
            <Ionicons
              name="refresh-outline"
              size={18}
              color="#64748B"
            />

            <Text style={styles.textoRestaurar}>
              Restaurar
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.cardDesenvolvedor}>
        <View style={styles.dadosDesenvolvedor}>
          <Text style={styles.desenvolvido}>
            Desenvolvido por
          </Text>

          <Text style={styles.nomeDesenvolvedor}>
            José C Carvalho
          </Text>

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
  cardApp: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 12,
    gap: 12,
    elevation: 0,
  },

  logo: {
    width: 85,
    height: 85,
    backgroundColor: "transparent",
  },

  infoApp: {
    flex: 1,
    gap: 3,
  },

  nome: {
    fontFamily: "Poppins_700Bold",
    fontSize: 19,
    color: "#1E293B",
  },

  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 15,
    color: "#1E293B",
  },

  descricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#64748B",
    lineHeight: 18,
  },

  descricaoCentralizada: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "#64748B",
    textAlign: "center",
  },

  versao: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#DC2626",
    marginTop: 3,
  },

  cardPrivacidade: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 12,
    gap: 12,
    elevation: 0,
  },

  infoPrivacidade: {
    flex: 1,
    gap: 3,
  },

  card: {
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.65)",
    padding: 12,
    alignItems: "center",
    gap: 7,
    elevation: 0,
  },

  cabecalhoPasta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  caminhoPasta: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.65)",
    borderRadius: 12,
    padding: 9,
    gap: 7,
  },

  textoPasta: {
    flexShrink: 1,
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#475569",
    textAlign: "center",
  },

  acoesPasta: {
    width: "100%",
    flexDirection: "row",
    gap: 8,
  },

  botaoPasta: {
    flex: 1,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "rgba(255,255,255,0.45)",
  },

  textoBotaoPasta: {
    flexShrink: 1,
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    color: "#DC2626",
    textAlign: "center",
  },

  textoRestaurar: {
    flexShrink: 1,
    fontFamily: "Poppins_500Medium",
    fontSize: 11,
    color: "#64748B",
    textAlign: "center",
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