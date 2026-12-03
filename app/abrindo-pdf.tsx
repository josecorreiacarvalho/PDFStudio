import { ActivityIndicator, View } from "react-native";

export default function AbrindoPDF() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#FFFFFF",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <ActivityIndicator size="large" color="#DC2626" />
    </View>
  );
}