import React, { memo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ImageProps,
  ImageStyle,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";

interface SimpleSafeImageProps extends Omit<ImageProps, "source"> {
  source: string | { uri: string } | null | undefined;
  style?: ImageStyle;
  fallbackText?: string;
  showLoader?: boolean;
  loaderColor?: string;
  placeholderStyle?: ViewStyle;
  placeholderTextStyle?: TextStyle;
  productData?: any;
}

export const SimpleSafeImage: React.FC<SimpleSafeImageProps> = memo(
  ({
    source,
    style,
    fallbackText = "Image not available",
    showLoader = true,
    loaderColor = "#666",
    placeholderStyle,
    placeholderTextStyle,
    productData,
    onLoad,
    onError,
    ...imageProps
  }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    // Extract URL from source
    let imageUrl: string | null = null;
    if (typeof source === "string") {
      imageUrl = source;
    } else if (source && typeof source === "object" && "uri" in source) {
      imageUrl = source.uri;
    }

    // Simple validation - just check if URL exists and is not empty
    const isValidUrl = imageUrl && imageUrl.trim().length > 0;

    // Debug logging in development
    if (__DEV__ && productData?.id) {
      console.log(`SimpleSafeImage [${productData.id}]:`, {
        originalSource: source,
        extractedUrl: imageUrl,
        isValid: isValidUrl,
        isLoading,
        hasError,
      });
    }

    const handleImageLoad = (event: any) => {
      setIsLoading(false);
      setHasError(false);
      onLoad?.(event);
    };

    const handleImageError = (event: any) => {
      setIsLoading(false);
      setHasError(true);
      onError?.(event);
    };

    // If no valid URL, show placeholder immediately
    if (!isValidUrl) {
      return (
        <View
          style={[
            styles.container,
            style,
            styles.placeholderContainer,
            placeholderStyle,
          ]}
        >
          <Text style={styles.placeholderIcon}>📷</Text>
          <Text
            style={[styles.placeholderText, placeholderTextStyle]}
            numberOfLines={2}
          >
            {fallbackText}
          </Text>
        </View>
      );
    }

    // If image errored, show placeholder
    if (hasError) {
      const categoryIcon = getCategoryIcon(productData?.category);
      return (
        <View
          style={[
            styles.container,
            style,
            styles.placeholderContainer,
            placeholderStyle,
          ]}
        >
          <Text style={styles.placeholderIcon}>{categoryIcon}</Text>
          <Text
            style={[styles.placeholderText, placeholderTextStyle]}
            numberOfLines={2}
          >
            {productData?.brand || fallbackText}
          </Text>
        </View>
      );
    }

    return (
      <View style={[styles.container, style]}>
        <Image
          {...imageProps}
          source={{ uri: imageUrl! }}
          style={style}
          onLoad={handleImageLoad}
          onError={handleImageError}
        />

        {isLoading && showLoader && (
          <View style={[styles.loadingOverlay]}>
            <ActivityIndicator size="small" color={loaderColor} />
            <Text style={[styles.loadingText, placeholderTextStyle]}>
              Loading...
            </Text>
          </View>
        )}
      </View>
    );
  }
);

// Helper function to get category-specific icons
const getCategoryIcon = (category?: string): string => {
  if (!category) return "📷";

  const categoryLower = category.toLowerCase();

  if (categoryLower.includes("shirt") || categoryLower.includes("top"))
    return "👕";
  if (categoryLower.includes("dress")) return "👗";
  if (categoryLower.includes("shoe") || categoryLower.includes("boot"))
    return "👟";
  if (categoryLower.includes("jacket") || categoryLower.includes("coat"))
    return "🧥";
  if (categoryLower.includes("bag") || categoryLower.includes("purse"))
    return "👜";
  if (categoryLower.includes("hat") || categoryLower.includes("cap"))
    return "🧢";
  if (categoryLower.includes("jean") || categoryLower.includes("pant"))
    return "👖";

  return "👔"; // Default fashion icon
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#f5f5f5",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(245, 245, 245, 0.8)",
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  placeholderContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#f8f8f8",
  },
  placeholderIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  placeholderText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    fontWeight: "500",
  },
});

SimpleSafeImage.displayName = "SimpleSafeImage";

export default SimpleSafeImage;
