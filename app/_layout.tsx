import { Stack, useRouter, useRootNavigationState } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import AlertaPDFProvider, { AlertaPDF as Alert } from "../components/AlertaPDF";
import PdfEngine, { type PDFExterno } from "../modules/pdf-engine";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const router = useRouter();
  const navigationState = useRootNavigationState();

  const [fontsLoaded, error] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || error) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, error]);

  useEffect(() => {
    if (!navigationState?.key || (!fontsLoaded && !error)) {
      return;
    }

    let ativo = true;

    function abrirPDF(arquivo: PDFExterno) {
      if (!ativo) return;

      if ("erro" in arquivo) {
        Alert.alert("Erro", arquivo.erro);
        return;
      }

      router.replace({
        pathname: "/leitor",
        params: {
          uri: arquivo.uri,
          nome: arquivo.name,
        },
      });
    }

    const inscricao = PdfEngine.ouvirPDFExterno(abrirPDF);

    PdfEngine.receberPDFExterno()
      .then((arquivo) => {
        if (arquivo) abrirPDF(arquivo);
      })
      .catch((falha) => {
        if (ativo) {
          Alert.alert("Erro", String(falha));
        }
      });

    return () => {
      ativo = false;
      inscricao.remove();
    };
  }, [navigationState?.key, fontsLoaded, error, router]);

  if (!fontsLoaded && !error) {
    return null;
  }

  return (
    <>
      <StatusBar style="dark" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "#FFFFFF",
          },
          animation: "fade",
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="abrindo-pdf" options={{ animation: "none" }} />

        <Stack.Screen
          name="leitor"
          options={{
            animation: "slide_from_right",
          }}
        />
      </Stack>

      <AlertaPDFProvider />
    </>
  );
}
