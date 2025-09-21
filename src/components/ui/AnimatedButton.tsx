import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Theme } from "../../theme";

const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

interface AnimatedButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  haptic?: boolean;
  glow?: boolean;
}

export const AnimatedButton: React.FC<AnimatedButtonProps> = ({
  title,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  icon,
  style,
  textStyle,
  haptic = true,
  glow = false,
}) => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const glowOpacity = useSharedValue(glow ? 0.8 : 0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const handlePressIn = () => {
    if (disabled || loading) return;

    scale.value = withSpring(0.95);
    if (glow) {
      glowOpacity.value = withTiming(1, { duration: 150 });
    }
  };

  const handlePressOut = () => {
    if (disabled || loading) return;

    scale.value = withSpring(1);
    if (glow) {
      glowOpacity.value = withTiming(0.8, { duration: 150 });
    }
  };

  const handlePress = () => {
    if (disabled || loading) return;

    if (haptic) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    onPress();
  };

  const getButtonStyle = (): ViewStyle => {
    const baseStyle = styles[variant];
    const sizeStyle = styles[`${size}Size`];

    return {
      ...baseStyle,
      ...sizeStyle,
      opacity: disabled ? 0.5 : 1,
    };
  };

  const getTextStyle = (): TextStyle => {
    const baseTextStyle = styles[`${variant}Text`];
    const sizeTextStyle = styles[`${size}Text`];

    return {
      ...baseTextStyle,
      ...sizeTextStyle,
    };
  };

  const renderContent = () => (
    <>
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === "outline" || variant === "ghost"
              ? Theme.colors.accent
              : Theme.colors.text
          }
        />
      ) : (
        <>
          {icon && icon}
          <Text style={[getTextStyle(), textStyle]}>{title}</Text>
        </>
      )}
    </>
  );

  if (variant === "primary") {
    return (
      <>
        {glow && (
          <Animated.View style={[styles.glowContainer, glowStyle]}>
            <LinearGradient
              colors={Theme.colors.gradients.primary}
              style={[styles.glow, getButtonStyle(), style]}
            />
          </Animated.View>
        )}
        <AnimatedTouchableOpacity
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          disabled={disabled || loading}
          style={[animatedStyle]}
        >
          <LinearGradient
            colors={Theme.colors.gradients.primary}
            style={[getButtonStyle(), style]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            {renderContent()}
          </LinearGradient>
        </AnimatedTouchableOpacity>
      </>
    );
  }

  return (
    <>
      {glow && (
        <Animated.View style={[styles.glowContainer, glowStyle]}>
          <LinearGradient
            colors={
              variant === "secondary"
                ? Theme.colors.gradients.accent
                : (["transparent", "transparent"] as const)
            }
            style={[styles.glow, getButtonStyle(), style]}
          />
        </Animated.View>
      )}
      <AnimatedTouchableOpacity
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        disabled={disabled || loading}
        style={[animatedStyle, getButtonStyle(), style]}
      >
        {renderContent()}
      </AnimatedTouchableOpacity>
    </>
  );
};

const styles = StyleSheet.create({
  // Variants
  primary: {
    borderRadius: Theme.borderRadius.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Theme.spacing.sm,
    ...Theme.shadows.glow,
  },

  secondary: {
    backgroundColor: Theme.colors.backgroundCard,
    borderRadius: Theme.borderRadius.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.glassBorder,
    ...Theme.shadows.md,
  },

  outline: {
    backgroundColor: "transparent",
    borderRadius: Theme.borderRadius.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Theme.spacing.sm,
    borderWidth: 2,
    borderColor: Theme.colors.accent,
  },

  ghost: {
    backgroundColor: "transparent",
    borderRadius: Theme.borderRadius.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Theme.spacing.sm,
  },

  // Sizes
  smSize: {
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    minHeight: 36,
  },

  mdSize: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    minHeight: 48,
  },

  lgSize: {
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.lg,
    minHeight: 56,
  },

  // Text Variants
  primaryText: {
    color: Theme.colors.text,
    fontWeight: Theme.typography.fontWeights.semibold,
  },

  secondaryText: {
    color: Theme.colors.text,
    fontWeight: Theme.typography.fontWeights.medium,
  },

  outlineText: {
    color: Theme.colors.accent,
    fontWeight: Theme.typography.fontWeights.medium,
  },

  ghostText: {
    color: Theme.colors.textSecondary,
    fontWeight: Theme.typography.fontWeights.medium,
  },

  // Text Sizes
  smText: {
    fontSize: Theme.typography.fontSizes.sm,
  },

  mdText: {
    fontSize: Theme.typography.fontSizes.md,
  },

  lgText: {
    fontSize: Theme.typography.fontSizes.lg,
  },

  // Glow Effect
  glowContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  glow: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: Theme.borderRadius["2xl"],
    opacity: 0.6,
  },
});

export default AnimatedButton;
