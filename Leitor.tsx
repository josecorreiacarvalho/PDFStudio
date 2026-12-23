import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
import { AlertaPDF as Alert } from "./components/AlertaPDF";
import { usePDFTheme, type Cores } from "./theme";

type LeitorProps = {
  uri: string;
  nome: string;
  onVoltar: () => void;
};

export default function Leitor({
  uri,
  nome,
  onVoltar,
}: LeitorProps) {
  const { colors } = usePDFTheme();
  const styles = criarEstilos(colors);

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
          onPress={onVoltar}
        >
          <Ionicons
            name="arrow-back"
            size={25}
            color={colors.text}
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
            color={colors.accent}
          />
        </Pressable>
      </View>

      <View style={styles.leitor}>
        {erro || !uri ? (
          <View style={styles.centralizado}>
            <Ionicons
              name="alert-circle-outline"
              size={45}
              color={colors.danger}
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
            color={colors.accent}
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
            color={
              pagina <= 1
                ? colors.inactive
                : colors.accent
            }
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
                ? colors.inactive
                : colors.accent
            }
          />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function criarEstilos(colors: Cores) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },

    cabecalho: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 10,
      paddingVertical: 8,
      gap: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },

    botao: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.button,
      alignItems: "center",
      justifyContent: "center",
    },

    nome: {
      flex: 1,
      fontFamily: "Poppins_600SemiBold",
      fontSize: 14,
      color: colors.text,
    },

    leitor: {
      flex: 1,
      backgroundColor: colors.reader,
      justifyContent: "center",
    },

    pdf: {
      flex: 1,
      width: "100%",
      backgroundColor: colors.reader,
    },

    centralizado: {
      alignItems: "center",
      padding: 24,
      gap: 12,
    },

    erro: {
      fontFamily: "Poppins_400Regular",
      color: colors.secondaryText,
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
      color: colors.secondaryText,
    },
  });
}