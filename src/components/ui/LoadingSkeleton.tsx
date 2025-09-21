import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Theme } from "../../theme";

const { width: screenWidth } = Dimensions.get("window");

interface LoadingSkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
  shimmer?: boolean;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  width = "100%",
  height = 20,
  borderRadius = Theme.borderRadius.md,
  style,
  shimmer = true,
}) => {
  const translateX = useSharedValue(-screenWidth);

  useEffect(() => {
    if (shimmer) {
      translateX.value = withRepeat(
        withTiming(screenWidth, { duration: 1200 }),
        -1,
        false
      );
    }
  }, [shimmer]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
        },
        style,
      ]}
    >
      {shimmer && (
        <Animated.View style={[styles.shimmerContainer, shimmerStyle]}>
          <LinearGradient
            colors={["transparent", "rgba(255, 255, 255, 0.1)", "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.shimmer}
          />
        </Animated.View>
      )}
    </View>
  );
};

// Card Skeleton for product cards - matches new design
export const CardSkeleton: React.FC = () => {
  return (
    <View style={styles.cardSkeleton}>
      {/* Large image skeleton - 70% */}
      <View style={styles.skeletonImageContainer}>
        <LoadingSkeleton width="100%" height={300} borderRadius={0} />
      </View>

      {/* Product info overlay skeleton - 30% */}
      <View style={styles.cardSkeletonOverlay}>
        {/* Top row: Brand and Price */}
        <View style={styles.skeletonTopRow}>
          <LoadingSkeleton width="60%" height={24} borderRadius={4} />
          <LoadingSkeleton width="25%" height={22} borderRadius={4} />
        </View>

        {/* Product name */}
        <LoadingSkeleton
          width="85%"
          height={16}
          borderRadius={4}
          style={{ marginVertical: 8 }}
        />

        {/* Tag row: Category and Color */}
        <View style={styles.skeletonTagRow}>
          <LoadingSkeleton width="25%" height={16} borderRadius={12} />
          <LoadingSkeleton width="20%" height={16} borderRadius={12} />
        </View>
      </View>
    </View>
  );
};

// Product skeleton that matches the black theme immersive layout
export const ProductSkeleton: React.FC = () => {
  return (
    <View style={styles.blackProductSkeleton}>
      {/* Category badge skeleton - top right */}
      <View style={styles.skeletonCategoryBadge}>
        <LoadingSkeleton width={60} height={16} borderRadius={16} />
      </View>

      {/* Large image skeleton - 85-90% */}
      <View style={styles.skeletonLargeImageContainer}>
        <LoadingSkeleton
          width="100%"
          height={600}
          borderRadius={0}
          style={styles.blackSkeletonImage}
        />
      </View>

      {/* Blurred bottom overlay skeleton */}
      <View style={styles.skeletonBlurOverlay}>
        <LoadingSkeleton
          width="40%"
          height={18}
          style={styles.blackSkeletonText}
        />
        <LoadingSkeleton
          width="60%"
          height={14}
          style={styles.blackSkeletonText}
        />
        <LoadingSkeleton
          width="25%"
          height={16}
          style={styles.blackSkeletonText}
        />
      </View>
    </View>
  );
};

// List Item Skeleton
export const ListItemSkeleton: React.FC = () => {
  return (
    <View style={styles.listItemSkeleton}>
      <LoadingSkeleton
        width={60}
        height={60}
        borderRadius={Theme.borderRadius.full}
      />
      <View style={styles.listItemContent}>
        <LoadingSkeleton
          width="70%"
          height={18}
          borderRadius={Theme.borderRadius.sm}
        />
        <LoadingSkeleton
          width="50%"
          height={14}
          borderRadius={Theme.borderRadius.sm}
        />
      </View>
    </View>
  );
};

// Avatar Skeleton
export const AvatarSkeleton: React.FC<{ size?: number }> = ({ size = 40 }) => {
  return <LoadingSkeleton width={size} height={size} borderRadius={size / 2} />;
};

// Text Line Skeleton
export const TextLineSkeleton: React.FC<{
  lines?: number;
  lastLineWidth?: string;
}> = ({ lines = 3, lastLineWidth = "60%" }) => {
  return (
    <View style={styles.textLines}>
      {Array.from({ length: lines }).map((_, index) => (
        <LoadingSkeleton
          key={index}
          width={index === lines - 1 ? lastLineWidth : "100%"}
          height={16}
          borderRadius={Theme.borderRadius.sm}
          style={{ marginBottom: index < lines - 1 ? Theme.spacing.sm : 0 }}
        />
      ))}
    </View>
  );
};

// Insight Card Skeleton
export const InsightCardSkeleton: React.FC = () => {
  return (
    <View style={styles.insightCardSkeleton}>
      <View style={styles.insightHeader}>
        <LoadingSkeleton
          width={80}
          height={80}
          borderRadius={Theme.borderRadius.full}
        />
        <View style={styles.insightHeaderText}>
          <LoadingSkeleton
            width="100%"
            height={20}
            borderRadius={Theme.borderRadius.sm}
          />
          <LoadingSkeleton
            width="70%"
            height={16}
            borderRadius={Theme.borderRadius.sm}
          />
        </View>
      </View>
      <TextLineSkeleton lines={2} />
    </View>
  );
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: "#DDDDDD", // Default light theme
    overflow: "hidden",
  },

  shimmerContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  shimmer: {
    flex: 1,
    width: screenWidth,
  },

  cardSkeleton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },

  skeletonImageContainer: {
    flex: 0.7,
    width: "100%",
  },

  cardSkeletonOverlay: {
    flex: 0.3,
    backgroundColor: "#FFFFFF",
    padding: 20,
    justifyContent: "space-between",
  },

  skeletonTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },

  skeletonTagRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },

  productSkeleton: {
    flex: 1,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },

  skeletonInfoOverlay: {
    flex: 0.3,
    backgroundColor: "#FFFFFF",
    padding: 20,
    justifyContent: "space-between",
  },

  // Black theme skeleton styles
  blackProductSkeleton: {
    flex: 1,
    backgroundColor: "#000000",
    position: "relative",
  },

  skeletonCategoryBadge: {
    position: "absolute",
    top: 60,
    right: 20,
    zIndex: 10,
  },

  skeletonLargeImageContainer: {
    flex: 1,
    position: "relative",
  },

  blackSkeletonImage: {
    backgroundColor: "#111111",
  },

  skeletonBlurOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 20,
    paddingVertical: 15,
    justifyContent: "space-between",
  },

  blackSkeletonText: {
    backgroundColor: "#333333",
    marginVertical: 2,
  },

  cardSkeletonContent: {
    marginTop: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },

  listItemSkeleton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.backgroundCard,
    borderRadius: Theme.borderRadius.lg,
    marginBottom: Theme.spacing.sm,
  },

  listItemContent: {
    flex: 1,
    marginLeft: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },

  textLines: {
    gap: Theme.spacing.sm,
  },

  insightCardSkeleton: {
    backgroundColor: Theme.colors.backgroundCard,
    borderRadius: Theme.borderRadius.xl,
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
    ...Theme.shadows.md,
  },

  insightHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Theme.spacing.md,
  },

  insightHeaderText: {
    flex: 1,
    marginLeft: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
});

export default LoadingSkeleton;
