import { log, logError } from '../config';
import fashionAPI from './FashionAPI';

interface QueuedFeedback {
  id: string; // Unique identifier for deduplication
  productId: string;
  action: 'like' | 'dislike' | 'love';
  timestamp: number;
  sessionId: string;
  requestId: string; // Unique request ID for backend idempotency
}

interface BatchProcessingResult {
  success: boolean;
  processedCount: number;
  failedCount: number;
  skippedCount: number; // Count of 409 conflicts (already processed)
  errors: string[];
}

export class FeedbackBatchProcessor {
  private static instance: FeedbackBatchProcessor;
  private feedbackQueue: QueuedFeedback[] = [];
  private processingInterval: ReturnType<typeof setInterval> | null = null;
  private isProcessing = false;
  private readonly BATCH_INTERVAL = 5000; // 5 seconds
  private readonly MAX_BATCH_SIZE = 20;
  private readonly MAX_QUEUE_SIZE = 50; // Limit total queue size
  private readonly MAX_RETRY_ATTEMPTS = 3;
  private readonly CLEANUP_INTERVAL = 50; // Clean up processed keys every 50 items
  private retryQueue: QueuedFeedback[] = [];
  private processedKeys = new Set<string>(); // Track processed feedback to avoid duplicates

  private constructor() {}

  static getInstance(): FeedbackBatchProcessor {
    if (!FeedbackBatchProcessor.instance) {
      FeedbackBatchProcessor.instance = new FeedbackBatchProcessor();
    }
    return FeedbackBatchProcessor.instance;
  }

  /**
   * Generate a unique deduplication key for a feedback item
   */
  private generateDeduplicationKey(productId: string, action: string, sessionId: string): string {
    return `${sessionId}:${productId}:${action}`;
  }

  /**
   * Check if feedback is a duplicate
   */
  private isDuplicate(feedback: QueuedFeedback): boolean {
    const key = this.generateDeduplicationKey(feedback.productId, feedback.action, feedback.sessionId);
    return this.processedKeys.has(key);
  }

  /**
   * Mark feedback as processed
   */
  private markAsProcessed(feedback: QueuedFeedback): void {
    const key = this.generateDeduplicationKey(feedback.productId, feedback.action, feedback.sessionId);
    this.processedKeys.add(key);
  }

  /**
   * Deduplicate feedback array to prevent duplicate submissions
   */
  private deduplicateFeedback(feedbackList: QueuedFeedback[]): QueuedFeedback[] {
    const seen = new Set<string>();
    const deduped: QueuedFeedback[] = [];

    for (const feedback of feedbackList) {
      const key = this.generateDeduplicationKey(feedback.productId, feedback.action, feedback.sessionId);

      // Skip if already processed in previous sessions
      if (this.processedKeys.has(key)) {
        log(`FeedbackBatchProcessor: Skipping already processed feedback: ${key}`);
        continue;
      }

      // Skip if duplicate in current batch
      if (seen.has(key)) {
        log(`FeedbackBatchProcessor: Skipping duplicate in batch: ${key}`);
        continue;
      }

      seen.add(key);
      deduped.push(feedback);
    }

    return deduped;
  }

  /**
   * Clean up old processed keys to prevent memory leaks
   */
  private cleanupProcessedKeys(): void {
    if (this.processedKeys.size > this.CLEANUP_INTERVAL) {
      const keysArray = Array.from(this.processedKeys);
      // Keep only the most recent 25 keys
      const recentKeys = keysArray.slice(-25);
      this.processedKeys = new Set(recentKeys);
      log(`FeedbackBatchProcessor: Cleaned up processed keys, kept ${recentKeys.length} recent keys`);
    }
  }

  /**
   * Start the batch processing system
   */
  start(): void {
    if (this.processingInterval) {
      log('FeedbackBatchProcessor: Already started');
      return;
    }

    log('FeedbackBatchProcessor: Starting batch processing');
    this.processingInterval = setInterval(() => {
      this.processBatch();
    }, this.BATCH_INTERVAL);
  }

  /**
   * Stop the batch processing system
   */
  stop(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
      log('FeedbackBatchProcessor: Stopped batch processing');
    }
  }

  /**
   * Add feedback to the queue for batch processing with deduplication
   * This provides instant response to the UI
   */
  queueFeedback(productId: string, action: 'like' | 'dislike' | 'love', sessionId: string): void {
    // Create unique identifiers for deduplication
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const id = `${productId}_${action}_${sessionId}_${Date.now()}`;

    const feedback: QueuedFeedback = {
      id,
      productId,
      action,
      timestamp: Date.now(),
      sessionId,
      requestId
    };

    // Check if this is a duplicate
    if (this.isDuplicate(feedback)) {
      log(`FeedbackBatchProcessor: Skipping duplicate feedback ${action} for product ${productId}`);
      return;
    }

    // Check if already in current queues
    const existsInQueue = this.feedbackQueue.some(item =>
      item.productId === productId &&
      item.action === action &&
      item.sessionId === sessionId
    ) || this.retryQueue.some(item =>
      item.productId === productId &&
      item.action === action &&
      item.sessionId === sessionId
    );

    if (existsInQueue) {
      log(`FeedbackBatchProcessor: Feedback already queued ${action} for product ${productId}`);
      return;
    }

    // Check queue size limit
    if (this.feedbackQueue.length >= this.MAX_QUEUE_SIZE) {
      log('FeedbackBatchProcessor: Queue at capacity, forcing immediate processing');
      this.processBatch();
    }

    this.feedbackQueue.push(feedback);

    log(`FeedbackBatchProcessor: Queued ${action} for product ${productId}, queue size: ${this.feedbackQueue.length}`);

    // If queue is getting large, process immediately
    if (this.feedbackQueue.length >= this.MAX_BATCH_SIZE) {
      log('FeedbackBatchProcessor: Queue full, processing immediately');
      this.processBatch();
    }
  }

  /**
   * Send immediate feedback for critical actions (optional)
   * Use sparingly to avoid rate limiting
   */
  async sendImmediateFeedback(productId: string, action: 'like' | 'dislike' | 'love', sessionId: string): Promise<boolean> {
    try {
      log(`FeedbackBatchProcessor: Sending immediate ${action} for product ${productId}`);
      await fashionAPI.sendFeedback(productId, action, sessionId);

      // Mark as processed even for immediate feedback
      const feedback: QueuedFeedback = {
        id: `immediate_${Date.now()}`,
        productId,
        action,
        timestamp: Date.now(),
        sessionId,
        requestId: `immediate_${Date.now()}`
      };
      this.markAsProcessed(feedback);

      return true;
    } catch (error) {
      logError('FeedbackBatchProcessor: Immediate feedback failed:', error);

      // Fallback to queue if immediate fails (unless it's a 409 or client error)
      if (error instanceof Error && (error.message.includes('409') || error.message.includes('already processed'))) {
        // It's a 409 - treat as success and mark as processed
        const feedback: QueuedFeedback = {
          id: `immediate_${Date.now()}`,
          productId,
          action,
          timestamp: Date.now(),
          sessionId,
          requestId: `immediate_${Date.now()}`
        };
        this.markAsProcessed(feedback);
        return true;
      }

      // Don't queue client errors (400-499) as they won't succeed on retry
      if (error instanceof Error && error.message.includes('HTTP 4')) {
        logError('FeedbackBatchProcessor: Client error in immediate feedback, not queuing:', error);
        return false;
      }

      // Only queue server errors and network errors
      this.queueFeedback(productId, action, sessionId);
      return false;
    }
  }

  /**
   * Get current queue status
   */
  getQueueStatus(): { queueSize: number; retryQueueSize: number; isProcessing: boolean } {
    return {
      queueSize: this.feedbackQueue.length,
      retryQueueSize: this.retryQueue.length,
      isProcessing: this.isProcessing
    };
  }

  /**
   * Force process current queue immediately
   */
  async flushQueue(): Promise<BatchProcessingResult> {
    return this.processBatch();
  }

  /**
   * Process queued feedback in batches
   */
  private async processBatch(): Promise<BatchProcessingResult> {
    if (this.isProcessing) {
      log('FeedbackBatchProcessor: Already processing, skipping');
      return {
        success: false,
        processedCount: 0,
        failedCount: 0,
        skippedCount: 0,
        errors: ['Already processing']
      };
    }

    // Combine retry queue with new items, deduplicate everything
    const allFeedback = [...this.retryQueue, ...this.feedbackQueue];
    const feedbackToProcess = this.deduplicateFeedback(allFeedback);

    if (feedbackToProcess.length === 0) {
      return {
        success: true,
        processedCount: 0,
        failedCount: 0,
        skippedCount: 0,
        errors: []
      };
    }

    log(`FeedbackBatchProcessor: Processing batch of ${feedbackToProcess.length} feedback items`);
    this.isProcessing = true;

    // Clear queues since we're processing everything
    this.feedbackQueue = [];
    this.retryQueue = [];

    const results: BatchProcessingResult = {
      success: true,
      processedCount: 0,
      failedCount: 0,
      skippedCount: 0,
      errors: []
    };

    // Use batch endpoint if we have multiple items, otherwise use individual
    if (feedbackToProcess.length > 1) {
      try {
        // Use batch API
        const batchData = feedbackToProcess.map(feedback => ({
          productId: feedback.productId,
          action: feedback.action,
          timestamp: new Date(feedback.timestamp).toISOString(),
        }));

        const batchResult = await fashionAPI.sendBatchFeedback(batchData, feedbackToProcess[0].sessionId);

        results.processedCount = batchResult.processed;
        results.skippedCount = batchResult.skipped;
        results.failedCount = batchResult.failed;

        // Mark all processed and skipped items as processed
        const successfulCount = batchResult.processed + batchResult.skipped;
        for (let i = 0; i < successfulCount && i < feedbackToProcess.length; i++) {
          this.markAsProcessed(feedbackToProcess[i]);
        }

        // Add failed items back to retry queue
        if (batchResult.failed > 0) {
          const failedItems = feedbackToProcess.slice(successfulCount);
          this.retryQueue.push(...failedItems);
          results.errors.push(`${batchResult.failed} items failed in batch processing`);
        }

      } catch (error) {
        // Batch failed entirely, fall back to individual processing
        logError('FeedbackBatchProcessor: Batch API failed, falling back to individual processing:', error);

        for (const feedback of feedbackToProcess) {
          try {
            await this.processSingleFeedback(feedback);
            results.processedCount++;
            this.markAsProcessed(feedback);
          } catch (error) {
            if (error instanceof Error && (error.message.includes('409') || error.message.includes('already processed'))) {
              log(`FeedbackBatchProcessor: Item already processed (409): ${feedback.productId} ${feedback.action}`);
              results.skippedCount++;
              this.markAsProcessed(feedback);
            } else if (error instanceof Error && error.message.includes('HTTP 4')) {
              logError('FeedbackBatchProcessor: Client error (not retrying):', error);
              results.failedCount++;
              results.errors.push(`Client error for ${feedback.productId}: ${error.message}`);
            } else {
              logError('FeedbackBatchProcessor: Server/network error (will retry):', error);
              results.failedCount++;
              results.errors.push(error instanceof Error ? error.message : 'Unknown error');
              this.retryQueue.push(feedback);
            }
          }
        }
      }
    } else {
      // Single item - use individual processing
      const feedback = feedbackToProcess[0];
      try {
        await this.processSingleFeedback(feedback);
        results.processedCount++;
        this.markAsProcessed(feedback);
      } catch (error) {
        if (error instanceof Error && (error.message.includes('409') || error.message.includes('already processed'))) {
          log(`FeedbackBatchProcessor: Item already processed (409): ${feedback.productId} ${feedback.action}`);
          results.skippedCount++;
          this.markAsProcessed(feedback);
        } else if (error instanceof Error && error.message.includes('HTTP 4')) {
          logError('FeedbackBatchProcessor: Client error (not retrying):', error);
          results.failedCount++;
          results.errors.push(`Client error for ${feedback.productId}: ${error.message}`);
        } else {
          logError('FeedbackBatchProcessor: Server/network error (will retry):', error);
          results.failedCount++;
          results.errors.push(error instanceof Error ? error.message : 'Unknown error');
          this.retryQueue.push(feedback);
        }
      }
    }

    // Clean up processed keys periodically
    this.cleanupProcessedKeys();

    this.isProcessing = false;

    log(`FeedbackBatchProcessor: Batch complete - processed: ${results.processedCount}, failed: ${results.failedCount}, skipped: ${results.skippedCount}`);

    if (results.failedCount > 0 && this.retryQueue.length > 0) {
      log(`FeedbackBatchProcessor: Added ${this.retryQueue.length} items to retry queue`);
    }

    return results;
  }

  /**
   * Process a single feedback item
   */
  private async processSingleFeedback(feedback: QueuedFeedback): Promise<void> {
    try {
      await fashionAPI.sendFeedback(
        feedback.productId,
        feedback.action,
        feedback.sessionId
      );
    } catch (error) {
      // Re-throw to be handled by caller
      throw error;
    }
  }

  /**
   * Clear all queues and reset state (useful for session changes)
   */
  clearQueues(): void {
    this.feedbackQueue = [];
    this.retryQueue = [];
    this.processedKeys.clear();
    log('FeedbackBatchProcessor: Cleared all queues and reset state');
  }

  /**
   * Get queue contents for debugging
   */
  getQueueContents(): {
    feedbackQueue: QueuedFeedback[];
    retryQueue: QueuedFeedback[];
    processedKeysCount: number;
  } {
    return {
      feedbackQueue: [...this.feedbackQueue],
      retryQueue: [...this.retryQueue],
      processedKeysCount: this.processedKeys.size
    };
  }
}

export default FeedbackBatchProcessor.getInstance();
