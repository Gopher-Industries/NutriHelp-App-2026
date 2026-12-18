import { createStackNavigator } from "@react-navigation/stack";

import BarcodeScannerScreen from "../screens/scan/BarcodeScannerScreen";
import ScanProductScreen from "../screens/scan/ScanProductScreen";

import { screenLayoutForGuests } from "./guestScreenLayout";
const Stack = createStackNavigator();

export default function ScanStack() {
  return (
    <Stack.Navigator
      initialRouteName="ScanProductScreen"
      screenLayout={screenLayoutForGuests}
    >
      <Stack.Screen
        name="ScanProductScreen"
        component={ScanProductScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="BarcodeScannerScreen"
        component={BarcodeScannerScreen}
        options={{ title: "Scan Barcode" }}
      />
    </Stack.Navigator>
  );
}
