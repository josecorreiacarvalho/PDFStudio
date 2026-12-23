import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
  type AlertButton,
  type AlertOptions,
} from "react-native";
import { usePDFTheme, type Cores } from "../theme";

type DadosAlerta = {
  titulo: string;
  mensagem?: string;
  botoes: AlertButton[];
  opcoes?: AlertOptions;
};

let exibirAlerta: ((dados: DadosAlerta) => void) | null = null;

export const AlertaPDF = {
  alert(
    titulo: string,
    mensagem?: string,
    botoes?: AlertButton[],
    opcoes?: AlertOptions,
  ) {
    exibirAlerta?.({
      titulo,
      mensagem,
      botoes: botoes?.length ? botoes : [{ text: "OK" }],
      opcoes,
    });
  },
};

export default function AlertaPDFProvider() {
  const { colors, isDark } = usePDFTheme();
  const styles = criarEstilos(colors, isDark);

  const [dados, setDados] = useState<DadosAlerta | null>(null);

  useEffect(() => {
    exibirAlerta = setDados;

    return () => {
      exibirAlerta = null;
    };
  }, []);

  function fechar() {
    if (dados?.opcoes?.cancelable) {
      setDados(null);
      dados.opcoes.onDismiss?.();
    }
  }

  function executar(botao: AlertButton) {
    setDados(null);
    botao.onPress?.();
  }

  return (
    <Modal
      visible={dados !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={fechar}
    >
      <Pressable
        style={[
          styles.fundo,
          dados?.titulo === "Tema do aplicativo" && styles.fundoTema,
        ]}
        onPress={fechar}
      >
        <Pressable
          style={[
            styles.card,
            dados?.titulo === "Tema do aplicativo" && styles.cardTema,
          ]}
          onPress={(evento) => evento.stopPropagation()}
        >
          <Text style={styles.titulo}>{dados?.titulo}</Text>

          {!!dados?.mensagem && (
            <ScrollView
              style={styles.rolagem}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.mensagem}>{dados.mensagem}</Text>
            </ScrollView>
          )}

          <View style={styles.botoes}>
            {dados?.botoes.map((botao, indice) => (
              <Pressable
                key={indice}
                onPress={() => executar(botao)}
                style={({ pressed }) => [
                  styles.botao,
                  botao.style === "cancel" && styles.cancelar,
                  botao.style === "destructive" && styles.excluir,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Text
                  style={[
                    styles.textoBotao,
                    botao.style === "cancel" && styles.textoCancelar,
                    botao.style === "destructive" && styles.textoExcluir,
                  ]}
                >
                  {botao.text ?? "OK"}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function criarEstilos(colors: Cores, isDark: boolean) {
  return StyleSheet.create({
    fundo: {
      flex: 1,
      backgroundColor: isDark ? "rgba(0,0,0,0.55)" : "rgba(15,23,42,0.35)",
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },

    card: {
      width: "100%",
      maxWidth: 360,
      backgroundColor: colors.modal,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: isDark ? "rgba(103,232,249,0.25)" : colors.border,
      padding: 24,
    },

    titulo: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 20,
      color: colors.text,
      textAlign: "center",
      marginBottom: 12,
    },

    rolagem: {
      maxHeight: 280,
    },

    mensagem: {
      fontFamily: "Poppins_400Regular",
      fontSize: 14,
      color: colors.secondaryText,
      textAlign: "center",
      lineHeight: 23,
    },

    botoes: {
      gap: 10,
      marginTop: 22,
    },

    botao: {
      backgroundColor: isDark
        ? "rgba(34,211,238,0.12)"
        : "rgba(8,126,149,0.10)",
      borderColor: isDark ? "rgba(34,211,238,0.30)" : "rgba(8,126,149,0.25)",
      borderWidth: 1,
      borderRadius: 14,
      minHeight: 48,
      paddingHorizontal: 16,
      paddingVertical: 12,
      alignItems: "center",
      justifyContent: "center",
    },

    cancelar: {
      backgroundColor: isDark
        ? "rgba(148,163,184,0.10)"
        : "rgba(100,116,139,0.10)",
      borderColor: isDark ? "rgba(148,163,184,0.25)" : "rgba(100,116,139,0.25)",
    },

    excluir: {
      backgroundColor: isDark ? "rgba(239,68,68,0.15)" : "rgba(220,38,38,0.08)",
      borderColor: isDark ? "rgba(239,68,68,0.35)" : "rgba(220,38,38,0.25)",
    },

    textoBotao: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 14,
      color: colors.cyan,
      textAlign: "center",
    },

    textoCancelar: {
      color: colors.secondaryText,
    },

    textoExcluir: {
      color: colors.danger,
    },
    fundoTema: {
      paddingHorizontal: 14,
    },

    cardTema: {
      maxWidth: "100%",
      borderRadius: 20,
       padding: 11,
      transform: [{ translateY: 75 }],
    },
  });
}
