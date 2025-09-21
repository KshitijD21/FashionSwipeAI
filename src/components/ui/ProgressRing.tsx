import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { Theme } from "../../theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  progress: number; // 0 to 1
  size?: number;
  strokeWidth?: number;
  children?: React.ReactNode;
  showPercentage?: boolean;
  animated?: boolean;
  duration?: number;
  colors?: readonly [string, string];
  backgroundColor?: string;
  style?: any;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 120,
  strokeWidth = 8,
  children,
  showPercentage = false,
  animated = true,
  duration = 1000,
  colors = Theme.colors.gradients.primary,
  backgroundColor = Theme.colors.tertiary,
  style,
}) => {
  const animatedProgress = useSharedValue(0);

  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;

  useEffect(() => {
    if (animated) {
      animatedProgress.value = withTiming(progress, { duration });
    } else {
      animatedProgress.value = progress;
    }
  }, [progress, animated, duration]);

  const strokeDasharray = `${circumference} ${circumference}`;

  const animatedProps = useAnimatedProps(() => {
    const strokeDashoffset =
      circumference - animatedProgress.value * circumference;
    return {
      strokeDashoffset,
    };
  });

  const center = size / 2;

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      <Svg width={size} height={size} style={styles.svg}>
        <Defs>
          <LinearGradient
            id="progressGradient"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <Stop offset="0%" stopColor={colors[0]} stopOpacity="1" />
            <Stop offset="100%" stopColor={colors[1]} stopOpacity="1" />
          </LinearGradient>
        </Defs>

        {/* Background Circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={backgroundColor}
          strokeWidth={strokeWidth}
          fill="transparent"
        />

        {/* Progress Circle */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke="url(#progressGradient)"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={strokeDasharray}
          strokeLinecap="round"
          animatedProps={animatedProps}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>

      <View style={styles.content}>
        {children}
        {showPercentage && (
          <Animated.Text style={styles.percentage}>
            {Math.round(progress * 100)}%
          </Animated.Text>
        )}
      </View>
    </View>
  );
};

// Pulsing Progress Ring for loading states
export const PulsingProgressRing: React.FC<ProgressRingProps> = (props) => {
  const pulseOpacity = useSharedValue(1);
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    pulseOpacity.value = withTiming(0.3, { duration: 1000 });
    pulseScale.value = withTiming(1.1, { duration: 1000 });

    const interval = setInterval(() => {
      pulseOpacity.value = withTiming(1, { duration: 1000 });
      pulseScale.value = withTiming(1, { duration: 1000 });

      setTimeout(() => {
        pulseOpacity.value = withTiming(0.3, { duration: 1000 });
        pulseScale.value = withTiming(1.1, { duration: 1000 });
      }, 1000);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }));

  return (
    <Animated.View style={pulseStyle}>
      <ProgressRing {...props} />
    </Animated.View>
  );
};

// Confidence Ring with dynamic colors
export const ConfidenceRing: React.FC<
  ProgressRingProps & { confidence: number }
> = ({ confidence, ...props }) => {
  const getConfidenceColors = (conf: number): readonly [string, string] => {
    if (conf < 0.3) return ["#FF6B6B", "#FF8E53"] as const; // Red to orange (low confidence)
    if (conf < 0.7) return ["#FFB800", "#06D6A0"] as const; // Orange to green (medium confidence)
    return ["#06D6A0", "#34D399"] as const; // High confidence
  };

  return (
    <ProgressRing
      {...props}
      progress={confidence}
      colors={getConfidenceColors(confidence)}
      showPercentage
    >
      <Text style={styles.confidenceLabel}>Confidence</Text>
    </ProgressRing>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },

  svg: {
    position: "absolute",
  },

  content: {
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },

  percentage: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Theme.colors.text,
    textAlign: "center",
  },

  confidenceLabel: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.medium,
    color: Theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: Theme.spacing.xs,
  },
});

export default ProgressRing;
