import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";

export type Tema = "claro" | "escuro" | "sistema";

const CHAVE = "@pdfstudio_tema";

const claro = {
  background: "#F1F5F9",
  text: "#1E293B",
  secondaryText: "#475569",
  card: "rgba(255,255,255,0.75)",
  border: "rgba(51,65,85,0.20)",
  iconBox: "rgba(30,64,175,0.10)",
  accent: "#DC2626",
  modal: "rgba(255,255,255,0.97)",
  button: "#E2E8F0",
  buttonText: "#1E293B",
  input: "#F1F5F9",
  overlay: "rgba(255,255,255,0.05)",
  cyan: "#087E95",
  danger: "#DC2626",
  inactive: "#94A3B8",
  reader: "#E2E8F0",
};

const escuro: typeof claro = {
  background: "#102A36",
  text: "#F8FAFC",
  secondaryText: "#CBD5E1",
  card: "rgba(255,255,255,0.09)",
  border: "rgba(255,255,255,0.16)",
  iconBox: "rgba(255,255,255,0.10)",
  accent: "#F87171",
  modal: "rgba(12,38,51,0.97)",
  button: "#245263",
  buttonText: "#F8FAFC",
  input: "#102A36",
  overlay: "rgba(8,28,40,0.10)",
  cyan: "#67E8F9",
  danger: "#FCA5A5",
  inactive: "#64748B",
  reader: "#1E293B",
};

export type Cores = typeof claro;

type TemaContexto = {
  tema: Tema;
  isDark: boolean;
  colors: Cores;
  definirTema: (tema: Tema) => Promise<void>;
};

const TemaContext = createContext<TemaContexto | null>(null);

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const sistema = useColorScheme();
  const [tema, setTema] = useState<Tema>("sistema");

  useEffect(() => {
    let ativo = true;

    AsyncStorage.getItem(CHAVE)
      .then((valor) => {
        if (
          ativo &&
          (valor === "claro" ||
            valor === "escuro" ||
            valor === "sistema")
        ) {
          setTema(valor);
        }
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, []);

  async function definirTema(novoTema: Tema) {
    setTema(novoTema);

    await AsyncStorage.setItem(CHAVE, novoTema);
  }

  const isDark =
    tema === "escuro" ||
    (tema === "sistema" && sistema === "dark");

  const colors = isDark ? escuro : claro;

  return (
    <TemaContext.Provider
      value={{
        tema,
        isDark,
        colors,
        definirTema,
      }}
    >
      {children}
    </TemaContext.Provider>
  );
}

export function usePDFTheme() {
  const contexto = useContext(TemaContext);

  if (!contexto) {
    throw new Error("ThemeProvider não encontrado.");
  }

  return contexto;
}