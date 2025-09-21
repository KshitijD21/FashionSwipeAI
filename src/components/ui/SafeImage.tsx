import React, { memo, useEffect, useState } from "react";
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
import {
  logImageLoadFailed,
  logImageSanitized,
  logImageValidationFailed,
} from "../../services/ImageErrorLogger";
import {
  extractCleanImageUrl,
  getFallbackStrategy,
  ImageUrlValidationResult,
  validateImageUrl,
} from "../../utils/imageUtils";

interface SafeImageProps extends Omit<ImageProps, "source"> {
  source: string | { uri: string } | null | undefined;
  style?: ImageStyle;
  fallbackText?: string;
  showLoader?: boolean;
  loaderColor?: string;
  placeholderStyle?: ViewStyle;
  placeholderTextStyle?: TextStyle;
  onValidationError?: (error: string, originalUrl?: string) => void;
  productData?: any; // For extracting additional context for better fallbacks
  enableLogging?: boolean;
}

interface SafeImageState {
  currentSource: string | null;
  isLoading: boolean;
  hasError: boolean;
  fallbackReason?: string;
  retryCount: number;
  loadingTimeoutId?: number;
}

const MAX_RETRY_COUNT = 2;
const LOADING_TIMEOUT = 10000; // 10 seconds timeout

export const SafeImage: React.FC<SafeImageProps> = memo(
  ({
    source,
    style,
    fallbackText,
    showLoader = true,
    loaderColor = "#666",
    placeholderStyle,
    placeholderTextStyle,
    onValidationError,
    productData,
    enableLogging = true,
    onLoad,
    onError,
    ...imageProps
  }) => {
    const [state, setState] = useState<SafeImageState>({
      currentSource: null,
      isLoading: false,
      hasError: false,
      retryCount: 0,
    });

    // Extract and validate URL from source
    const processImageSource = (
      source: SafeImageProps["source"]
    ): ImageUrlValidationResult => {
      let urlToValidate: string | null = null;

      if (typeof source === "string") {
        urlToValidate = source;
      } else if (source && typeof source === "object" && "uri" in source) {
        urlToValidate = source.uri;
      } else if (productData) {
        // Try to extract from product data if direct source fails
        urlToValidate = extractCleanImageUrl(productData);
      }

      return validateImageUrl(urlToValidate);
    };

    // Initialize and process image source
    useEffect(() => {
      const validation = processImageSource(source);

      if (validation.isValid && validation.sanitizedUrl) {
        setState((prev) => {
          // Clear any existing timeout
          if (prev.loadingTimeoutId) {
            clearTimeout(prev.loadingTimeoutId);
          }

          // Set new loading timeout
          const timeoutId = setTimeout(() => {
            setState((current) => ({
              ...current,
              isLoading: false,
              hasError: true,
              fallbackReason: "Image loading timeout",
            }));
          }, LOADING_TIMEOUT);

          return {
            ...prev,
            currentSource: validation.sanitizedUrl!,
            isLoading: true,
            hasError: false,
            fallbackReason: validation.fallbackReason,
            loadingTimeoutId: timeoutId,
          };
        });

        // Log sanitization if URL was modified
        if (enableLogging && validation.fallbackReason) {
          const originalUrl =
            typeof source === "string"
              ? source
              : source && typeof source === "object" && "uri" in source
              ? source.uri
              : "unknown";

          logImageSanitized(
            productData?.id || "unknown",
            originalUrl || "",
            validation.sanitizedUrl!,
            validation.fallbackReason
          );
        }
      } else {
        // Handle validation failure
        setState((prev) => {
          // Clear any existing timeout
          if (prev.loadingTimeoutId) {
            clearTimeout(prev.loadingTimeoutId);
          }

          return {
            ...prev,
            currentSource: null,
            isLoading: false,
            hasError: true,
            fallbackReason: validation.fallbackReason,
            loadingTimeoutId: undefined,
          };
        });

        if (enableLogging) {
          const originalUrl =
            typeof source === "string"
              ? source
              : source && typeof source === "object" && "uri" in source
              ? source.uri
              : "unknown";

          logImageValidationFailed(
            productData?.id || "unknown",
            originalUrl || "",
            validation.fallbackReason || "Unknown validation error"
          );
        }

        onValidationError?.(
          validation.fallbackReason || "Unknown validation error",
          typeof source === "string" ? source : undefined
        );
      }

      // Cleanup timeout on unmount
      return () => {
        setState((prev) => {
          if (prev.loadingTimeoutId) {
            clearTimeout(prev.loadingTimeoutId);
          }
          return prev;
        });
      };
    }, [source, productData, enableLogging, onValidationError]);

    // Handle successful image load
    const handleImageLoad = (event: any) => {
      setState((prev) => {
        // Clear loading timeout
        if (prev.loadingTimeoutId) {
          clearTimeout(prev.loadingTimeoutId);
        }

        return {
          ...prev,
          isLoading: false,
          hasError: false,
          loadingTimeoutId: undefined,
        };
      });
      onLoad?.(event);
    };

    // Handle image load error with retry logic
    const handleImageError = (event: any) => {
      setState((prev) => {
        // Clear loading timeout
        if (prev.loadingTimeoutId) {
          clearTimeout(prev.loadingTimeoutId);
        }

        const newRetryCount = prev.retryCount + 1;

        if (newRetryCount <= MAX_RETRY_COUNT && prev.currentSource) {
          // Retry with cache busting
          const separator = prev.currentSource.includes("?") ? "&" : "?";
          const cacheBustingUrl = `${
            prev.currentSource
          }${separator}_t=${Date.now()}`;

          setTimeout(() => {
            setState((current) => {
              // Set new loading timeout for retry
              const timeoutId = setTimeout(() => {
                setState((timeoutState) => ({
                  ...timeoutState,
                  isLoading: false,
                  hasError: true,
                  fallbackReason: "Image loading timeout after retry",
                }));
              }, LOADING_TIMEOUT);

              return {
                ...current,
                currentSource: cacheBustingUrl,
                isLoading: true,
                retryCount: newRetryCount,
                loadingTimeoutId: timeoutId,
              };
            });
          }, 1000 * newRetryCount); // Progressive delay

          return {
            ...prev,
            retryCount: newRetryCount,
            loadingTimeoutId: undefined,
          };
        }

        // Max retries reached or no source to retry
        return {
          ...prev,
          isLoading: false,
          hasError: true,
          retryCount: newRetryCount,
          loadingTimeoutId: undefined,
        };
      });

      if (enableLogging) {
        logImageLoadFailed(
          productData?.id || "unknown",
          state.currentSource || "unknown",
          event,
          state.retryCount
        );
      }

      onError?.(event);
    };

    // Render loading state
    if (state.isLoading && showLoader) {
      return (
        <View style={[styles.container, style, styles.loadingContainer]}>
          <ActivityIndicator size="small" color={loaderColor} />
          <Text style={[styles.loadingText, placeholderTextStyle]}>
            Loading...
          </Text>
        </View>
      );
    }

    // Render error/fallback state
    if (state.hasError || !state.currentSource) {
      const fallbackStrategy = productData
        ? getFallbackStrategy(productData)
        : "generic";

      let placeholderIcon = "📷";
      let placeholderMainText = fallbackText || "Image not available";

      // Customize placeholder based on context
      if (fallbackStrategy === "brand" && productData?.brand) {
        placeholderIcon = "🏷️";
        placeholderMainText = productData.brand;
      } else if (fallbackStrategy === "category" && productData?.category) {
        placeholderIcon = getCategoryIcon(productData.category);
        placeholderMainText = productData.category;
      }

      return (
        <View
          style={[
            styles.container,
            style,
            styles.placeholderContainer,
            placeholderStyle,
          ]}
        >
          <Text style={styles.placeholderIcon}>{placeholderIcon}</Text>
          <Text
            style={[styles.placeholderText, placeholderTextStyle]}
            numberOfLines={2}
          >
            {placeholderMainText}
          </Text>
          {state.fallbackReason && __DEV__ && (
            <Text style={styles.debugText}>{state.fallbackReason}</Text>
          )}
        </View>
      );
    }

    // Render successful image
    return (
      <Image
        {...imageProps}
        source={{ uri: state.currentSource }}
        style={style}
        onLoad={handleImageLoad}
        onError={handleImageError}
      />
    );
  }
);

// Helper function to get category-specific icons
const getCategoryIcon = (category: string): string => {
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
  if (categoryLower.includes("skirt")) return "👩‍🦱";
  if (categoryLower.includes("accessory") || categoryLower.includes("jewelry"))
    return "💍";
  if (categoryLower.includes("watch")) return "⌚";

  return "👔"; // Default fashion icon
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#f5f5f5",
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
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
  debugText: {
    fontSize: 10,
    color: "#999",
    marginTop: 4,
    textAlign: "center",
    fontStyle: "italic",
  },
});

SafeImage.displayName = "SafeImage";

export default SafeImage;
