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
  private readonly QUEUE_SIZE = 10;
  private readonly PREFETCH_THRESHOLD = 3;
  private readonly MAX_CONCURRENT_LOADS = 3;
  private currentLoadingPromises: Promise<void>[] = [];
  private requestDeduplication = new Set<string>();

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
    this.requestDeduplication.clear();

    log('ProductQueueManager: Initializing with session:', sessionId);

    // Load initial batch of products
    await this.loadInitialBatch();
  }

  /**
   * Get the next product from the queue
   * Automatically triggers prefetching if needed
   */
  async getNextProduct(): Promise<FashionProduct | null> {
    if (this.productQueue.length === 0) {
      log('ProductQueueManager: Queue empty, loading emergency product');
      await this.loadEmergencyProduct();
    }

    const product = this.productQueue.shift();

    if (!product) {
      return null;
    }

    // Remove from image cache when consumed
    this.removeFromImageCache(product);

    // Check if we need to prefetch more products
    if (this.productQueue.length <= this.PREFETCH_THRESHOLD) {
      log(`ProductQueueManager: Queue low (${this.productQueue.length}), triggering prefetch`);
      this.prefetchProducts(); // Don't await - run in background
    }

    log(`ProductQueueManager: Serving product ${product.id}, queue size: ${this.productQueue.length}`);
    return product;
  }

  /**
   * Get queue status for debugging
   */
  getQueueStatus(): { queueSize: number; preloadedCount: number; isLoading: boolean } {
    const preloadedCount = this.productQueue.filter(p => p.preloaded).length;
    return {
      queueSize: this.productQueue.length,
      preloadedCount,
      isLoading: this.isLoading
    };
  }

  /**
   * Clear the queue (for session reset)
   */
  clear(): void {
    log('ProductQueueManager: Clearing queue');
    this.productQueue.forEach(product => this.removeFromImageCache(product));
    this.productQueue = [];
    this.requestDeduplication.clear();
    this.isLoading = false;
  }

  /**
   * Load initial batch of products
   */
  private async loadInitialBatch(): Promise<void> {
    if (!this.sessionId || this.isLoading) return;

    this.isLoading = true;

    try {
      log('ProductQueueManager: Loading initial batch');

      // Load products concurrently but limit concurrent requests
      const loadPromises: Promise<void>[] = [];

      for (let i = 0; i < this.QUEUE_SIZE && i < this.MAX_CONCURRENT_LOADS; i++) {
        loadPromises.push(this.loadSingleProduct());
      }

      await Promise.all(loadPromises);

      // Load remaining products in background
      if (this.productQueue.length < this.QUEUE_SIZE) {
        this.loadRemainingProducts();
      }

    } catch (error) {
      logError('ProductQueueManager: Failed to load initial batch:', error);
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Load remaining products in background
   */
  private async loadRemainingProducts(): Promise<void> {
    const remaining = this.QUEUE_SIZE - this.productQueue.length;
    if (remaining <= 0) return;

    const loadPromises: Promise<void>[] = [];

    for (let i = 0; i < remaining && i < this.MAX_CONCURRENT_LOADS; i++) {
      loadPromises.push(this.loadSingleProduct());
    }

    try {
      await Promise.all(loadPromises);
      log(`ProductQueueManager: Loaded ${loadPromises.length} additional products`);
    } catch (error) {
      logError('ProductQueueManager: Failed to load remaining products:', error);
    }
  }

  /**
   * Prefetch products when queue is low
   */
  private async prefetchProducts(): Promise<void> {
    if (this.isLoading) {
      log('ProductQueueManager: Already loading, skipping prefetch');
      return;
    }

    this.isLoading = true;

    try {
      const needed = this.QUEUE_SIZE - this.productQueue.length;
      const loadPromises: Promise<void>[] = [];

      for (let i = 0; i < needed && i < this.MAX_CONCURRENT_LOADS; i++) {
        loadPromises.push(this.loadSingleProduct());
      }

      if (loadPromises.length > 0) {
        await Promise.all(loadPromises);
        log(`ProductQueueManager: Prefetched ${loadPromises.length} products`);
      }

    } catch (error) {
      logError('ProductQueueManager: Prefetch failed:', error);
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Load a single product and add to queue
   */
  private async loadSingleProduct(): Promise<void> {
    if (!this.sessionId) {
      throw new Error('No session ID available');
    }

    // Deduplication key for this request
    const dedupeKey = `${this.sessionId}-${Date.now()}-${Math.random()}`;

    if (this.requestDeduplication.has(dedupeKey)) {
      log('ProductQueueManager: Skipping duplicate request');
      return;
    }

    this.requestDeduplication.add(dedupeKey);

    try {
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
      }

    } catch (error) {
      logError('ProductQueueManager: Failed to load single product:', error);
    } finally {
      this.requestDeduplication.delete(dedupeKey);
    }
  }

  /**
   * Load emergency product when queue is empty
   */
  private async loadEmergencyProduct(): Promise<void> {
    if (!this.sessionId) return;

    try {
      log('ProductQueueManager: Loading emergency product');
      await this.loadSingleProduct();
    } catch (error) {
      logError('ProductQueueManager: Emergency product load failed:', error);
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
