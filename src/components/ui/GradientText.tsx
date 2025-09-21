import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Text, TextStyle } from "react-native";
import { Theme } from "../../theme";

interface GradientTextProps {
  children: string;
  colors?: readonly [string, string, ...string[]];
  style?: TextStyle;
  start?: { x: number; y: number };
  end?: { x: number; y: number };
}

export const GradientText: React.FC<GradientTextProps> = ({
  children,
  colors = Theme.colors.gradients.primary,
  style,
  start = { x: 0, y: 0 },
  end = { x: 1, y: 0 },
}) => {
  return (
    <MaskedView
      maskElement={
        <Text style={[style, { backgroundColor: "transparent" }]}>
          {children}
        </Text>
      }
    >
      <LinearGradient colors={colors} start={start} end={end}>
        <Text style={[style, { opacity: 0 }]}>{children}</Text>
      </LinearGradient>
    </MaskedView>
  );
};

// Animated Gradient Text with shimmer effect
export const ShimmerText: React.FC<GradientTextProps> = ({
  children,
  colors = ["#FFFFFF", Theme.colors.accent, "#FFFFFF"],
  style,
}) => {
  return (
    <GradientText
      colors={colors}
      style={{
        fontSize: Theme.typography.fontSizes["2xl"],
        fontWeight: Theme.typography.fontWeights.bold,
        textAlign: "center",
        ...style,
      }}
    >
      {children}
    </GradientText>
  );
};

// Neon Glow Text
export const NeonText: React.FC<GradientTextProps> = ({
  children,
  colors = Theme.colors.gradients.neon,
  style,
}) => {
  return (
    <GradientText
      colors={[colors[0], colors[1]]}
      style={{
        fontSize: Theme.typography.fontSizes.xl,
        fontWeight: Theme.typography.fontWeights.bold,
        textShadowColor: colors[0],
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 10,
        ...style,
      }}
    >
      {children}
    </GradientText>
  );
};

export default GradientText;
