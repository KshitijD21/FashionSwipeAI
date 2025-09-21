import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SwipeAction } from "../components/animations/SwipeGestures";
import { ProductCard } from "../components/cards/ProductCard";
import { ProductSkeleton } from "../components/ui/LoadingSkeleton";
import fashionAPI from "../services/FashionAPI";
import feedbackBatchProcessor from "../services/FeedbackBatchProcessor";
import { productQueueManager } from "../services/ProductQueueManager";
import { FashionProduct } from "../types/Fashion";
import {
  SwipeScreenNavigationProp,
  SwipeScreenRouteProp,
} from "../types/Navigation";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

interface SwipeScreenProps {
  navigation: SwipeScreenNavigationProp;
  route: SwipeScreenRouteProp;
}

export const SwipeScreen: React.FC<SwipeScreenProps> = ({
  navigation,
  route,
}) => {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentProduct, setCurrentProduct] = useState<FashionProduct | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [queueStatus, setQueueStatus] = useState({
    queueSize: 0,
    preloadedCount: 0,
    isLoading: false,
  });

  // Initialize session and start batch systems
  useEffect(() => {
    initializeSession();

    // Start the feedback batch processor
    feedbackBatchProcessor.start();

    // Cleanup on unmount
    return () => {
      feedbackBatchProcessor.stop();
      productQueueManager.clear();
    };
  }, []);

  // Monitor queue status for debugging
  useEffect(() => {
    const interval = setInterval(() => {
      setQueueStatus(productQueueManager.getQueueStatus());
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const initializeSession = async () => {
    try {
      setLoading(true);

      // Create or get existing session - handle 404s gracefully
      let session;
      try {
        session = await fashionAPI.getSession();
      } catch (error) {
        // If session doesn't exist (404), create a new one
        console.log("Session not found, creating new session");
        session = null;
      }

      if (!session) {
        try {
          session = await fashionAPI.createSession();
        } catch (error) {
          console.error("Failed to create session:", error);
          throw new Error("Could not establish session with server");
        }
      }

      setSessionId(session.session_id);

      // Initialize the product queue manager
      await productQueueManager.initialize(session.session_id);

      // Load first product from queue
      await loadNextProduct();
    } catch (error) {
      console.error("Failed to initialize session:", error);
      // Don't show technical errors to users, provide friendly message
      Alert.alert(
        "Connection Issue", 
        "We're having trouble connecting to our servers. Please check your internet connection and try again.",
        [
          { text: "Retry", onPress: initializeSession },
          { text: "Cancel", style: "cancel" }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const loadNextProduct = async () => {
    try {
      const product = await productQueueManager.getNextProduct();

      if (product) {
        setCurrentProduct(product);
        console.log("Loaded product from queue:", product.id);
      } else {
        console.log("Queue empty, loading product directly");
        // Fallback to direct API call if queue is empty
        await loadProductDirectly();
      }
    } catch (error) {
      console.error("Failed to load next product:", error);
      // Fallback to direct API call - don't show error to user
      try {
        await loadProductDirectly();
      } catch (fallbackError) {
        console.error("Fallback product loading also failed:", fallbackError);
        // Only show user-friendly message if all attempts fail
        setCurrentProduct(null);
      }
    }
  };

  // Fallback method for direct API calls when queue fails
  const loadProductDirectly = async () => {
    if (!sessionId) return;

    try {
      const response = await fashionAPI.getRecommendation(sessionId);
      const recommendation = (response as any).recommendation || response;
      const productData = recommendation.product;

      if (!productData) {
        throw new Error("No product data in API response");
      }

      const product: FashionProduct = {
        id: productData.product_id || productData.id,
        name: productData.name,
        brand: productData.brand,
        price: productData.price,
        imageUrl: productData.image || productData.urls?.image,
        category: productData.category,
        subcategory: productData.subcategory,
        color: productData.color,
        season: productData.season,
        gender: productData.gender,
        description: productData.description,
        features: recommendation.features || [],
      };

      setCurrentProduct(product);
    } catch (error) {
      console.error("Direct product load failed:", error);
      Alert.alert("Error", "Failed to load recommendations. Please try again.");
    }
  };

  const handleSwipe = useCallback(
    async (action: SwipeAction) => {
      if (!currentProduct || !sessionId) return;

      console.log(
        `Instant swipe response: ${action} for product ${currentProduct.id}`
      );

      // INSTANT UI UPDATE - Move to next product immediately
      try {
        const nextProduct = await productQueueManager.getNextProduct();
        if (nextProduct) {
          setCurrentProduct(nextProduct);
        } else {
          // If no product in queue, load directly as fallback
          await loadProductDirectly();
        }
      } catch (error) {
        console.error("Failed to load next product after swipe:", error);
        // Don't show error to user, just try direct loading
        try {
          await loadProductDirectly();
        } catch (fallbackError) {
          console.error("Fallback loading failed:", fallbackError);
          // Continue silently - user can retry by swiping or refreshing
        }
      }

      // BACKGROUND PROCESSING - Queue the feedback for batch processing
      try {
        feedbackBatchProcessor.queueFeedback(
          currentProduct.id,
          action,
          sessionId
        );

        console.log(
          `Queued ${action} feedback for product ${currentProduct.id}`
        );
      } catch (error) {
        console.error("Failed to queue feedback:", error);
        // Feedback queueing failure should not impact user experience
        // The system will continue working without this feedback
      }
    },
    [currentProduct, sessionId]
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.blackContainer}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingTitle}>Fashion AI</Text>
          <Text style={styles.loadingSubtitle}>
            Initializing batch loading...
          </Text>
          <ProductSkeleton />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      <SafeAreaView style={styles.blackContainer}>
        {/* Minimal Header - Black Theme with Queue Status */}
        <View style={styles.blackHeader}>
          <Text style={styles.whiteText}>Fashion AI</Text>
          {__DEV__ && (
            <Text style={styles.debugText}>
              Queue: {queueStatus.queueSize} | Preloaded:{" "}
              {queueStatus.preloadedCount}
            </Text>
          )}
        </View>

        {/* Main Content - Full Screen Card */}
        <View style={styles.cardContainer}>
          {currentProduct ? (
            <ProductCard product={currentProduct} onSwipe={handleSwipe} />
          ) : (
            <ProductSkeleton />
          )}
        </View>
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  blackContainer: {
    flex: 1,
    backgroundColor: "#000000", // Pure black
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },

  loadingTitle: {
    fontSize: 28,
    fontWeight: "600",
    color: "#FFFFFF", // White text for black theme
    marginBottom: 20,
    textAlign: "center",
  },

  loadingSubtitle: {
    fontSize: 16,
    fontWeight: "400",
    color: "#AAAAAA", // Light gray for subtitle
    marginBottom: 40,
    textAlign: "center",
  },

  blackHeader: {
    backgroundColor: "#000000",
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 10,
    alignItems: "center",
  },

  whiteText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
  },

  debugText: {
    color: "#666666",
    fontSize: 12,
    fontWeight: "400",
    marginTop: 5,
  },

  cardContainer: {
    flex: 1,
  },
});

export default SwipeScreen;
