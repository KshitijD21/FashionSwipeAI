import React from "react";
import { View } from "react-native";
import SafeImage from "../components/ui/SafeImage";
import SimpleSafeImage from "../components/ui/SimpleSafeImage";

// Test component to verify SafeImage components work correctly
export const SafeImageTest: React.FC = () => {
  console.log("SafeImageTest: Testing SafeImage components...");

  // Test SafeImage import
  console.log("SafeImage component:", SafeImage);

  // Test SimpleSafeImage import
  console.log("SimpleSafeImage component:", SimpleSafeImage);

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <SafeImage
        source="https://example.com/test.jpg"
        style={{ width: 100, height: 100, marginBottom: 20 }}
        fallbackText="SafeImage Test"
      />
      <SimpleSafeImage
        source="https://example.com/test2.jpg"
        style={{ width: 100, height: 100 }}
        fallbackText="SimpleSafeImage Test"
      />
    </View>
  );
};

export default SafeImageTest;
