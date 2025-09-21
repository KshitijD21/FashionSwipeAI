/**
 * Centralized image error logging service
 * Provides comprehensive logging and monitoring for image-related issues
 */

export interface ImageErrorLog {
  timestamp: string;
  productId: string;
  errorType: 'validation_failed' | 'load_failed' | 'prefetch_failed' | 'sanitized' | 'fallback_used';
  originalUrl?: string;
  sanitizedUrl?: string;
  errorMessage?: string;
  userAgent?: string;
  stackTrace?: string;
  retryCount?: number;
  component: 'SafeImage' | 'ProductQueueManager' | 'Other';
}

class ImageErrorLogger {
  private static instance: ImageErrorLogger;
  private errorLogs: ImageErrorLog[] = [];
  private readonly MAX_LOGS = 100; // Keep only recent logs in memory

  static getInstance(): ImageErrorLogger {
    if (!ImageErrorLogger.instance) {
      ImageErrorLogger.instance = new ImageErrorLogger();
    }
    return ImageErrorLogger.instance;
  }

  /**
   * Log an image-related error or event
   */
  logImageError(data: Omit<ImageErrorLog, 'timestamp' | 'userAgent'>): void {
    const logEntry: ImageErrorLog = {
      ...data,
      timestamp: new Date().toISOString(),
      userAgent: this.getUserAgent(),
    };

    // Add to in-memory logs
    this.errorLogs.unshift(logEntry);

    // Keep only recent logs
    if (this.errorLogs.length > this.MAX_LOGS) {
      this.errorLogs = this.errorLogs.slice(0, this.MAX_LOGS);
    }

    // Console logging for development
    if (__DEV__) {
      this.logToConsole(logEntry);
    }

    // In production, this could send to analytics/monitoring service
    this.sendToAnalytics(logEntry);
  }

  /**
   * Get recent error logs for debugging
   */
  getRecentLogs(limit: number = 20): ImageErrorLog[] {
    return this.errorLogs.slice(0, limit);
  }

  /**
   * Get error statistics for monitoring
   */
  getErrorStats(): {
    totalErrors: number;
    errorsByType: Record<string, number>;
    errorsByComponent: Record<string, number>;
    recentErrorRate: number; // errors in last hour
  } {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const recentErrors = this.errorLogs.filter(log =>
      new Date(log.timestamp) > oneHourAgo
    );

    const errorsByType: Record<string, number> = {};
    const errorsByComponent: Record<string, number> = {};

    this.errorLogs.forEach(log => {
      errorsByType[log.errorType] = (errorsByType[log.errorType] || 0) + 1;
      errorsByComponent[log.component] = (errorsByComponent[log.component] || 0) + 1;
    });

    return {
      totalErrors: this.errorLogs.length,
      errorsByType,
      errorsByComponent,
      recentErrorRate: recentErrors.length
    };
  }

  /**
   * Clear all logs (useful for testing)
   */
  clearLogs(): void {
    this.errorLogs = [];
  }

  /**
   * Get problematic URLs for debugging
   */
  getProblematicUrls(): Array<{ url: string; count: number; lastSeen: string }> {
    const urlCounts = new Map<string, { count: number; lastSeen: string }>();

    this.errorLogs.forEach(log => {
      if (log.originalUrl) {
        const existing = urlCounts.get(log.originalUrl) || { count: 0, lastSeen: log.timestamp };
        urlCounts.set(log.originalUrl, {
          count: existing.count + 1,
          lastSeen: log.timestamp > existing.lastSeen ? log.timestamp : existing.lastSeen
        });
      }
    });

    return Array.from(urlCounts.entries())
      .map(([url, data]) => ({ url, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 problematic URLs
  }

  private logToConsole(logEntry: ImageErrorLog): void {
    const severity = this.getLogSeverity(logEntry.errorType);
    const message = `[ImageError] ${logEntry.errorType} - Product: ${logEntry.productId}`;

    switch (severity) {
      case 'error':
        console.error(message, logEntry);
        break;
      case 'warn':
        console.warn(message, logEntry);
        break;
      default:
        console.log(message, logEntry);
    }
  }

  private sendToAnalytics(logEntry: ImageErrorLog): void {
    // In production, implement actual analytics/monitoring integration
    // Examples:
    // - Sentry: Sentry.addBreadcrumb({ message: logEntry.errorMessage, data: logEntry });
    // - Firebase Analytics: analytics().logEvent('image_error', logEntry);
    // - Custom API: await fetch('/api/analytics/image-errors', { method: 'POST', body: JSON.stringify(logEntry) });

    if (!__DEV__) {
      // Placeholder for production analytics
      // analytics.track('image_error', logEntry);
    }
  }

  private getLogSeverity(errorType: ImageErrorLog['errorType']): 'error' | 'warn' | 'info' {
    switch (errorType) {
      case 'validation_failed':
      case 'load_failed':
        return 'error';
      case 'prefetch_failed':
      case 'fallback_used':
        return 'warn';
      case 'sanitized':
        return 'info';
      default:
        return 'warn';
    }
  }

  private getUserAgent(): string {
    // In React Native, you might want to get device info instead
    return 'React Native App';
  }
}

// Export singleton instance
export const imageErrorLogger = ImageErrorLogger.getInstance();

// Convenience functions for common logging scenarios
export const logImageValidationFailed = (productId: string, originalUrl: string, reason: string) => {
  imageErrorLogger.logImageError({
    productId,
    errorType: 'validation_failed',
    originalUrl,
    errorMessage: reason,
    component: 'SafeImage'
  });
};

export const logImageLoadFailed = (productId: string, url: string, error: any, retryCount?: number) => {
  imageErrorLogger.logImageError({
    productId,
    errorType: 'load_failed',
    originalUrl: url,
    errorMessage: error?.message || String(error),
    stackTrace: error?.stack,
    retryCount,
    component: 'SafeImage'
  });
};

export const logImagePrefetchFailed = (productId: string, url: string, error: any) => {
  imageErrorLogger.logImageError({
    productId,
    errorType: 'prefetch_failed',
    originalUrl: url,
    errorMessage: error?.message || String(error),
    stackTrace: error?.stack,
    component: 'ProductQueueManager'
  });
};

export const logImageSanitized = (productId: string, originalUrl: string, sanitizedUrl: string, reason: string) => {
  imageErrorLogger.logImageError({
    productId,
    errorType: 'sanitized',
    originalUrl,
    sanitizedUrl,
    errorMessage: reason,
    component: 'SafeImage'
  });
};

export const logImageFallbackUsed = (productId: string, originalUrl: string, reason: string) => {
  imageErrorLogger.logImageError({
    productId,
    errorType: 'fallback_used',
    originalUrl,
    errorMessage: reason,
    component: 'SafeImage'
  });
};
