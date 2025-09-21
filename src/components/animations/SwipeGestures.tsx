import * as Haptics from "expo-haptics";
import React from "react";
import { Dimensions, ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

export type SwipeAction = "like" | "dislike" | "love";

interface SwipeGestureProps {
  children: React.ReactNode;
  onSwipe: (action: SwipeAction) => void;
  disabled?: boolean;
  style?: ViewStyle;
  threshold?: number;
  rotationFactor?: number;
  scaleFactor?: number;
}

export const SwipeGesture: React.FC<SwipeGestureProps> = ({
  children,
  onSwipe,
  disabled = false,
  style,
  threshold = screenWidth * 0.4,
  rotationFactor = 0.1,
  scaleFactor = 0.95,
}) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const pan = Gesture.Pan()
    .onBegin(() => {
      scale.value = withSpring(scaleFactor);
    })
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
      rotation.value = event.translationX * rotationFactor;
    })
    .onEnd((event) => {
      const { translationX, translationY, velocityX, velocityY } = event;
      let action: SwipeAction | null = null;

      // Love gesture: swipe up
      if (
        translationY < -threshold &&
        Math.abs(velocityY) > Math.abs(velocityX)
      ) {
        action = "love";
        translateY.value = withTiming(-screenHeight, { duration: 300 });
        translateX.value = withTiming(translationX * 1.2, { duration: 300 });
        opacity.value = withTiming(0, { duration: 300 });
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Heavy);
      }
      // Like gesture: swipe right
      else if (
        translationX > threshold ||
        (translationX > 0 && velocityX > 1000)
      ) {
        action = "like";
        translateX.value = withTiming(screenWidth + 100, { duration: 300 });
        translateY.value = withTiming(translationY * 1.2, { duration: 300 });
        opacity.value = withTiming(0, { duration: 300 });
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
      }
      // Dislike gesture: swipe left
      else if (
        translationX < -threshold ||
        (translationX < 0 && velocityX < -1000)
      ) {
        action = "dislike";
        translateX.value = withTiming(-screenWidth - 100, { duration: 300 });
        translateY.value = withTiming(translationY * 1.2, { duration: 300 });
        opacity.value = withTiming(0, { duration: 300 });
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
      }

      if (action) {
        runOnJS(onSwipe)(action);
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        rotation.value = withSpring(0);
        scale.value = withSpring(1);
        opacity.value = withSpring(1);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotation.value}deg` },
        { scale: scale.value },
      ],
      opacity: opacity.value,
    };
  });

  const resetCard = () => {
    translateX.value = 0;
    translateY.value = 0;
    rotation.value = 0;
    scale.value = 1;
    opacity.value = 1;
  };

  React.useEffect(() => {
    resetCard();
  }, [children]);

  return (
    <GestureDetector gesture={disabled ? Gesture.Manual() : pan}>
      <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>
    </GestureDetector>
  );
};

export default SwipeGesture;
