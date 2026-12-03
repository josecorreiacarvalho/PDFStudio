import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Pdf from "react-native-pdf";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlertaPDF as Alert } from "../components/AlertaPDF";

export default function Leitor() {
  const router = useRouter();

  const { uri, nome } = useLocalSearchParams<{
    uri: string;
    nome: string;
  }>();

  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        if (uri) {
          const salva = await AsyncStorage.getItem(
            `@pdfstudio_pagina:${uri}`
          );

          if (ativo && salva) {
            const numero = Number(salva);

            setPagina(
              Number.isInteger(numero) && numero > 0
                ? numero
                : 1
            );
          }
        }
      } finally {
        if (ativo) setPronto(true);
      }
    }

    carregar().catch(() => {});

    return () => {
      ativo = false;
    };
  }, [uri]);

  async function compartilhar() {
    if (!uri) return;

    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
        });
      }
    } catch {
      Alert.alert(
        "Erro",
        "Não foi possível compartilhar o documento."
      );
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.cabecalho}>
        <Pressable
          style={styles.botao}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={25}
            color="#1E293B"
          />
        </Pressable>

        <Text style={styles.nome} numberOfLines={1}>
          {nome ?? "Leitor PDF"}
        </Text>

        <Pressable
          style={styles.botao}
          onPress={compartilhar}
        >
          <Ionicons
            name="share-social-outline"
            size={24}
            color="#DC2626"
          />
        </Pressable>
      </View>

      <View style={styles.leitor}>
        {erro || !uri ? (
          <View style={styles.centralizado}>
            <Ionicons
              name="alert-circle-outline"
              size={45}
              color="#DC2626"
            />

            <Text style={styles.erro}>
              {erro || "Nenhum PDF selecionado."}
            </Text>
          </View>
        ) : pronto ? (
          <Pdf
            source={{
              uri,
              cache: false,
            }}
            page={pagina}
            minScale={1}
            maxScale={5}
            spacing={8}
            enablePaging={false}
            trustAllCerts={false}
            onLoadComplete={(quantidade) => {
              setTotal(quantidade);
            }}
            onPageChanged={(atual, quantidade) => {
              setPagina(atual);
              setTotal(quantidade);

              AsyncStorage.setItem(
                `@pdfstudio_pagina:${uri}`,
                String(atual)
              ).catch(() => {});
            }}
            onError={(falha) => {
              setErro(String(falha));
            }}
            style={styles.pdf}
          />
        ) : (
          <ActivityIndicator
            size="large"
            color="#DC2626"
          />
        )}
      </View>

      <View style={styles.rodape}>
        <Pressable
          style={styles.botao}
          disabled={pagina <= 1}
          onPress={() =>
            setPagina((atual) => Math.max(1, atual - 1))
          }
        >
          <Ionicons
            name="chevron-back"
            size={26}
            color={pagina <= 1 ? "#CBD5E1" : "#DC2626"}
          />
        </Pressable>

        <Text style={styles.paginas}>
          Página {pagina} de {total || "..."}
        </Text>

        <Pressable
          style={styles.botao}
          disabled={!total || pagina >= total}
          onPress={() =>
            setPagina((atual) =>
              Math.min(total, atual + 1)
            )
          }
        >
          <Ionicons
            name="chevron-forward"
            size={26}
            color={
              !total || pagina >= total
                ? "#CBD5E1"
                : "#DC2626"
            }
          />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },

  botao: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },

  nome: {
    flex: 1,
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#1E293B",
  },

  leitor: {
    flex: 1,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
  },

  pdf: {
    flex: 1,
    width: "100%",
    backgroundColor: "#F1F5F9",
  },

  centralizado: {
    alignItems: "center",
    padding: 24,
    gap: 12,
  },

  erro: {
    fontFamily: "Poppins_400Regular",
    color: "#64748B",
    textAlign: "center",
  },

  rodape: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 10,
  },

  paginas: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: "#475569",
  },
});