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
    backgroundColor: "rgba(51,65,85,0.25)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "rgba(248,250,252,0.96)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.95)",
    padding: 24,
  },
  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 20,
    color: "#1E293B",
    textAlign: "center",
    marginBottom: 12,
  },
  rolagem: {
    maxHeight: 280,
  },
  mensagem: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    color: "#475569",
    textAlign: "center",
    lineHeight: 23,
  },
  botoes: {
    gap: 10,
    marginTop: 22,
  },
  botao: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FECACA",
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelar: {
    backgroundColor: "#E2E8F0",
    borderColor: "#CBD5E1",
  },
  excluir: {
    backgroundColor: "#FECACA",
    borderColor: "#FCA5A5",
  },
  textoBotao: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#B91C1C",
    textAlign: "center",
  },
  textoCancelar: {
    color: "#475569",
  },
  textoExcluir: {
    color: "#991B1B",
  },
});