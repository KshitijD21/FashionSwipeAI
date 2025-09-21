import { Image } from 'react-native';
import { log, logError } from '../config';
import { FashionProduct } from '../types/Fashion';
import { extractCleanImageUrl, validateImageUrl } from '../utils/imageUtils';
import fashionAPI from './FashionAPI';
import { logImagePrefetchFailed } from './ImageErrorLogger';

interface QueuedProduct extends FashionProduct {
  preloaded: boolean;
  loadingStarted: boolean;
}

export class ProductQueueManager {
  private static instance: ProductQueueManager;
  private productQueue: QueuedProduct[] = [];
  private isLoading = false;
  private sessionId: string | null = null;
  private readonly QUEUE_SIZE = 10; // Target queue size
  private readonly PREFETCH_THRESHOLD = 5; // Refill when 5 remaining
  private readonly REQUEST_DELAY_MS = 600; // Reduced delay between requests for faster loading
  private readonly INITIAL_LOAD_COUNT = 8; // Load 8 initially for smooth swiping
  private activeRequestPromise: Promise<void> | null = null;
  private isRateLimited = false;
  private rateLimitRetryAfter = 0;
  private lastRequestTime = 0;

  private constructor() {}

  static getInstance(): ProductQueueManager {
    if (!ProductQueueManager.instance) {
      ProductQueueManager.instance = new ProductQueueManager();
    }
    return ProductQueueManager.instance;
  }

  /**
   * Initialize the queue manager with a session ID
   */
  async initialize(sessionId: string): Promise<void> {
    this.sessionId = sessionId;
    this.productQueue = [];

    log('ProductQueueManager: Initializing with session:', sessionId);

    // Load initial products for smooth swiping (8 products)
    await this.loadProducts(this.INITIAL_LOAD_COUNT);

    // Ensure we have at least 5 products loaded before considering initialization complete
    if (this.productQueue.length < 5) {
      log(`ProductQueueManager: Only ${this.productQueue.length} products loaded, loading more...`);
      await this.loadProducts(5 - this.productQueue.length);
    }

    // Load remaining products immediately to fill the queue
    const remaining = this.QUEUE_SIZE - this.productQueue.length;
    if (remaining > 0) {
      // Use setTimeout with short delay to avoid overwhelming the API
      setTimeout(() => {
        this.loadProducts(remaining);
      }, 200);
    }
  }

  /**
   * Get the next product from the queue
   * Automatically triggers prefetching if needed
   */
  async getNextProduct(): Promise<FashionProduct | null> {
    if (this.productQueue.length === 0) {
      log('ProductQueueManager: Queue empty, loading emergency product');
      await this.loadProducts(1);
    }

    const product = this.productQueue.shift();

    if (!product) {
      return null;
    }

    // Remove from image cache when consumed
    this.removeFromImageCache(product);

    // Check if we need to refill queue (when down to 5 remaining)
    if (this.productQueue.length <= this.PREFETCH_THRESHOLD) {
      log(`ProductQueueManager: Queue low (${this.productQueue.length}), triggering refill to ${this.QUEUE_SIZE}`);
      // Load enough to fill back to target size, but don't await
      setTimeout(() => {
        const needed = this.QUEUE_SIZE - this.productQueue.length;
        if (needed > 0) {
          this.loadProducts(needed);
        }
      }, 50); // Reduced delay for faster refill
    }

    log(`ProductQueueManager: Serving product ${product.id}, queue size: ${this.productQueue.length}`);
    return product;
  }

  /**
   * Get queue status for debugging
   */
  getQueueStatus(): { queueSize: number; preloadedCount: number; isLoading: boolean; isRateLimited: boolean; rateLimitRetryAfter: number } {
    const preloadedCount = this.productQueue.filter(p => p.preloaded).length;
    return {
      queueSize: this.productQueue.length,
      preloadedCount,
      isLoading: this.isLoading,
      isRateLimited: this.isRateLimited,
      rateLimitRetryAfter: this.rateLimitRetryAfter
    };
  }

  /**
   * Check if queue has sufficient products for smooth swiping
   */
  hasMinimumProducts(): boolean {
    return this.productQueue.length >= this.PREFETCH_THRESHOLD;
  }

  /**
   * Clear the queue (for session reset)
   */
  clear(): void {
    log('ProductQueueManager: Clearing queue');
    this.productQueue.forEach(product => this.removeFromImageCache(product));
    this.productQueue = [];
    this.isLoading = false;
    this.isRateLimited = false;
    this.rateLimitRetryAfter = 0;
    this.activeRequestPromise = null;
  }

  /**
   * Load specified number of products sequentially to prevent flooding
   */
  private async loadProducts(count: number): Promise<void> {
    if (!this.sessionId || count <= 0) return;

    // Prevent multiple concurrent loading operations
    if (this.activeRequestPromise) {
      log('ProductQueueManager: Already loading, waiting for completion...');
      await this.activeRequestPromise;
      return;
    }

    // Check rate limiting
    if (this.isRateLimited) {
      const timeUntilRetry = this.rateLimitRetryAfter - Date.now();
      if (timeUntilRetry > 0) {
        log(`ProductQueueManager: Rate limited, skipping load (retry in ${Math.ceil(timeUntilRetry / 1000)}s)`);
        return;
      } else {
        this.isRateLimited = false;
        log('ProductQueueManager: Rate limit expired, resuming');
      }
    }

    this.isLoading = true;

    const loadPromise = this.performSequentialLoad(count);
    this.activeRequestPromise = loadPromise;

    try {
      await loadPromise;
    } finally {
      this.isLoading = false;
      this.activeRequestPromise = null;
    }
  }

  /**
   * Perform sequential loading of products
   */
  private async performSequentialLoad(count: number): Promise<void> {
    log(`ProductQueueManager: Loading ${count} products sequentially`);

    let loaded = 0;

    for (let i = 0; i < count; i++) {
      if (this.isRateLimited) {
        log(`ProductQueueManager: Rate limited, stopping after ${loaded} products`);
        break;
      }

      try {
        await this.loadSingleProduct();
        loaded++;

        // Add delay between requests except for the last one
        if (i < count - 1) {
          await this.delay(this.REQUEST_DELAY_MS);
        }
      } catch (error) {
        logError(`ProductQueueManager: Failed to load product ${i + 1}:`, error);
      }
    }

    log(`ProductQueueManager: Loaded ${loaded}/${count} products, queue size: ${this.productQueue.length}`);
  }

  /**
   * Utility method to add delays between requests
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Load a single product and add to queue
   */
  private async loadSingleProduct(): Promise<void> {
    if (!this.sessionId) {
      throw new Error('No session ID available');
    }

    try {
      // Enforce delay between requests for rate limiting
      const timeSinceLastRequest = Date.now() - this.lastRequestTime;
      if (timeSinceLastRequest < this.REQUEST_DELAY_MS) {
        await this.delay(this.REQUEST_DELAY_MS - timeSinceLastRequest);
      }

      this.lastRequestTime = Date.now();

      const response = await fashionAPI.getRecommendation(this.sessionId);
      const recommendation = (response as any).recommendation || response;
      const productData = recommendation.product;

      if (!productData) {
        throw new Error('No product data in API response');
      }

      // Extract and validate image URL using the new utility
      const cleanImageUrl = extractCleanImageUrl(productData);

      const product: QueuedProduct = {
        id: productData.product_id || productData.id,
        name: productData.name,
        brand: productData.brand,
        price: productData.price,
        imageUrl: cleanImageUrl || '', // Use empty string as fallback instead of undefined
        category: productData.category,
        subcategory: productData.subcategory,
        color: productData.color,
        season: productData.season,
        gender: productData.gender,
        description: productData.description,
        features: recommendation.features || [],
        preloaded: false,
        loadingStarted: false
      };

      // Check for duplicates before adding
      const isDuplicate = this.productQueue.some(p => p.id === product.id);
      if (!isDuplicate) {
        this.productQueue.push(product);
        log(`ProductQueueManager: Added product ${product.id} to queue`);

        // Start image preloading in background
        this.preloadImage(product);
      } else {
        log(`ProductQueueManager: Skipping duplicate product ${product.id}`);
      }

    } catch (error: any) {
      // Handle rate limiting specifically
      if (error.message && error.message.includes('Too many recommendation requests')) {
        this.isRateLimited = true;
        // Set retry after 60 seconds as indicated by the error
        this.rateLimitRetryAfter = Date.now() + 60000;
        log('ProductQueueManager: Rate limit detected, will retry in 60 seconds');
      }

      logError('ProductQueueManager: Failed to load single product:', error);
      throw error; // Re-throw to stop the loading sequence
    }
  }

  /**
   * Preload product image
   */
  private async preloadImage(product: QueuedProduct): Promise<void> {
    if (product.loadingStarted || !product.imageUrl) return;

    // Validate image URL before attempting to preload
    const validation = validateImageUrl(product.imageUrl);
    if (!validation.isValid) {
      logError(`ProductQueueManager: Invalid image URL for product ${product.id}:`, validation.fallbackReason);
      return;
    }

    product.loadingStarted = true;

    try {
      log(`ProductQueueManager: Preloading image for product ${product.id}`);
      // Use sanitized URL if available
      const urlToPreload = validation.sanitizedUrl || product.imageUrl;
      await Image.prefetch(urlToPreload);
      product.preloaded = true;
      log(`ProductQueueManager: Successfully preloaded image for product ${product.id}`);
    } catch (error) {
      const urlToPreload = validation.sanitizedUrl || product.imageUrl;
      logError(`ProductQueueManager: Failed to preload image for product ${product.id}:`, error);

      // Use centralized error logging
      logImagePrefetchFailed(product.id, urlToPreload, error);
    }
  }

  /**
   * Remove image from cache when product is consumed
   */
  private removeFromImageCache(product: FashionProduct): void {
    // React Native doesn't have a direct way to remove from cache
    // This is a placeholder for future implementation if needed
    log(`ProductQueueManager: Product ${product.id} consumed, image cache cleanup noted`);
  }
}

// Export singleton instance
export const productQueueManager = ProductQueueManager.getInstance();
export default productQueueManager;
