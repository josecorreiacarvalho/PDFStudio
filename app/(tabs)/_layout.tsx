import { Tabs, usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type IconName = keyof typeof Ionicons.glyphMap;

type Aba = {
  titulo: string;
  rota: "/" | "/arquivos" | "/converter" | "/ferramentas" | "/ajustes";
  icone: IconName;
};

const abas: Aba[] = [
  {
    titulo: "Arquivos",
    rota: "/arquivos",
    icone: "folder-open-outline",
  },
  {
    titulo: "Converter",
    rota: "/converter",
    icone: "swap-horizontal-outline",
  },
  {
    titulo: "Início",
    rota: "/",
    icone: "grid-outline",
  },
  {
    titulo: "Ferramentas",
    rota: "/ferramentas",
    icone: "construct-outline",
  },
  {
    titulo: "Ajustes",
    rota: "/ajustes",
    icone: "settings-outline",
  },
];

function BarraNavegacao() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View style={styles.barra}>
        {abas.map((aba) => {
          const ativa = pathname === aba.rota;
          const cor = ativa ? "#DC2626" : "#334155";

          return (
            <Pressable
              key={aba.rota}
              onPress={() => router.navigate(aba.rota)}
              accessibilityRole="tab"
              accessibilityState={{ selected: ativa }}
              style={styles.botao}
            >
              <Ionicons
                name={aba.icone}
                size={aba.rota === "/" ? 29 : 26}
                color={cor}
              />

              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.texto, { color: cor }]}
              >
                {aba.titulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <ImageBackground
      source={require("../../assets/images/pdf-background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <Tabs
        tabBar={() => <BarraNavegacao />}
        screenOptions={{
          headerShown: false,
          sceneStyle: {
            backgroundColor: "transparent",
            overflow: "hidden",
          },
        }}
      >
        <Tabs.Screen name="arquivos" />
        <Tabs.Screen name="converter" />
        <Tabs.Screen name="index" />
        <Tabs.Screen name="ferramentas" />
        <Tabs.Screen name="ajustes" />
      </Tabs>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  container: {
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingTop: 0,
    marginTop: 0,
    backgroundColor: "transparent",
  },

  barra: {
    flexDirection: "row",
    alignItems: "center",
    height: 65,
    backgroundColor: "rgba(226,232,240,0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.50)",
    paddingHorizontal: 2,
  },

  botao: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  texto: {
    fontFamily: "Poppins_500Medium",
    fontSize: 10,
    textAlign: "center",
    width: "100%",
    includeFontPadding: false,
  },
});