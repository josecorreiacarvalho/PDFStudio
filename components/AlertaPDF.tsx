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
    opcoes?: AlertOptions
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
      <Pressable style={styles.fundo} onPress={fechar}>
        <Pressable
          style={styles.card}
          onPress={(evento) => evento.stopPropagation()}
        >
          <Text style={styles.titulo}>
            {dados?.titulo}
          </Text>

          {!!dados?.mensagem && (
            <ScrollView
              style={styles.rolagem}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.mensagem}>
                {dados.mensagem}
              </Text>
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

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "rgba(12,38,51,0.97)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(103,232,249,0.25)",
    padding: 24,
  },

  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 20,
    color: "#F8FAFC",
    textAlign: "center",
    marginBottom: 12,
  },

  rolagem: {
    maxHeight: 280,
  },

  mensagem: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    color: "#CBD5E1",
    textAlign: "center",
    lineHeight: 23,
  },

  botoes: {
    gap: 10,
    marginTop: 22,
  },

  botao: {
    backgroundColor: "rgba(34,211,238,0.12)",
    borderColor: "rgba(34,211,238,0.30)",
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelar: {
    backgroundColor: "rgba(148,163,184,0.10)",
    borderColor: "rgba(148,163,184,0.25)",
  },

  excluir: {
    backgroundColor: "rgba(239,68,68,0.15)",
    borderColor: "rgba(239,68,68,0.35)",
  },

  textoBotao: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#67E8F9",
    textAlign: "center",
  },

  textoCancelar: {
    color: "#CBD5E1",
  },

  textoExcluir: {
    color: "#FCA5A5",
  },
});