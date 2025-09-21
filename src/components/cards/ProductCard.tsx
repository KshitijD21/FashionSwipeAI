import React, { useState } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import {
  FashionProduct,
  formatProductForDisplay,
  getCategoryDisplayName,
} from "../../types/Fashion";
import { SwipeAction, SwipeGesture } from "../animations/SwipeGestures";
import SimpleSafeImage from "../ui/SimpleSafeImage";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

interface ProductCardProps {
  product: FashionProduct;
  onSwipe: (action: SwipeAction) => void;
  style?: any;
  disabled?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSwipe,
  style,
  disabled = false,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const scale = useSharedValue(0.95);

  const displayProduct = formatProductForDisplay(product);
  const categoryDisplayName = getCategoryDisplayName(product.category);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleImageLoad = () => {
    setImageLoaded(true);
    scale.value = withSpring(1, { damping: 15, stiffness: 100 });
  };

  return (
    <SwipeGesture
      onSwipe={onSwipe}
      disabled={disabled}
      style={StyleSheet.flatten([styles.cardContainer, style])}
    >
      <Animated.View style={[styles.card, animatedStyle]}>
        {/* Category Badge - Top Right */}
        <View style={styles.topRightCategory}>
          <Text style={styles.categoryBadgeText}>{categoryDisplayName}</Text>
        </View>

        {/* Full Screen Product Image - 85-90% */}
        <View style={styles.largeImageContainer}>
          <SimpleSafeImage
            source={product.imageUrl}
            style={styles.fullScreenImage}
            onLoad={handleImageLoad}
            productData={product}
            showLoader={true}
            loaderColor="#666"
            resizeMode="cover"
          />
        </View>

        {/* Blurred Bottom Overlay - 5-10% */}
        <View style={styles.blurOverlay}>
          <View style={styles.overlayInfo}>
            <Text style={styles.whiteBrandText} numberOfLines={1}>
              {displayProduct.brand}
            </Text>
            <Text style={styles.grayProductText} numberOfLines={2}>
              {displayProduct.name}
            </Text>
            <Text style={styles.whitePriceText}>{displayProduct.price}</Text>
          </View>
        </View>
      </Animated.View>
    </SwipeGesture>
  );
};

// Stack of Cards Component
interface CardStackProps {
  cards: FashionProduct[];
  onSwipe: (product: FashionProduct, action: SwipeAction) => void;
  currentIndex: number;
  maxVisible?: number;
}

export const CardStack: React.FC<CardStackProps> = ({
  cards,
  onSwipe,
  currentIndex,
  maxVisible = 3,
}) => {
  const renderCard = (product: FashionProduct, index: number) => {
    const relativeIndex = index - currentIndex;

    if (relativeIndex < 0 || relativeIndex >= maxVisible) {
      return null;
    }

    const scale = 1 - relativeIndex * 0.05;
    const translateY = relativeIndex * 8;
    const opacity = 1 - relativeIndex * 0.2;

    return (
      <Animated.View
        key={product.id}
        style={[
          styles.stackCard,
          {
            transform: [{ scale }, { translateY }],
            opacity,
            zIndex: maxVisible - relativeIndex,
          },
        ]}
      >
        <ProductCard
          product={product}
          onSwipe={(action) => onSwipe(product, action)}
          disabled={relativeIndex !== 0}
        />
      </Animated.View>
    );
  };

  return (
    <View style={styles.stackContainer}>
      {cards.map((card, index) => renderCard(card, index))}
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    flex: 1,
    width: screenWidth,
    height: screenHeight,
  },

  card: {
    flex: 1,
    backgroundColor: "#000000",
    position: "relative",
  },

  // Category badge in top right
  topRightCategory: {
    position: "absolute",
    top: 60,
    right: 20,
    backgroundColor: "#333333",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
  },

  categoryBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "500",
  },

  // Large image container - 85-90% of screen
  largeImageContainer: {
    flex: 1,
    position: "relative",
  },

  fullScreenImage: {
    width: "100%",
    height: "100%",
  },

  // Blurred bottom overlay - 5-10% of screen
  blurOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: screenHeight * 0.1, // 10% of screen
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 20,
    paddingVertical: 15,
    justifyContent: "center",
  },

  overlayInfo: {
    alignItems: "flex-start",
  },

  whiteBrandText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },

  grayProductText: {
    color: "#CCCCCC",
    fontSize: 14,
    marginTop: 2,
  },

  whitePriceText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 4,
  },

  // Card Stack Styles (kept for compatibility)
  stackContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  stackCard: {
    position: "absolute",
  },
});

export default ProductCard;
