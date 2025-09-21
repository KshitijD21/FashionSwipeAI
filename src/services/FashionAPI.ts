import AsyncStorage from '@react-native-async-storage/async-storage';
import { Config, getApiUrl, isDevelopment, log, logError } from '../config';
import {
    LinUCBAnalytics,
    LinUCBAPIResponse,
    LinUCBFeedback,
    LinUCBRecommendation,
    LinUCBSession
} from '../types/LinUCB';

class FashionAPI {
  private baseURL = Config.api.baseUrl;
  private currentSessionId: string | null = null;
  private retryCount = Config.api.retryCount;
  private retryDelay = Config.api.retryDelay;
  private timeout = Config.api.timeout;

  constructor() {
    this.initializeSession();
  }

  // Session Management
  async initializeSession(): Promise<void> {
    try {
      const savedSessionId = await AsyncStorage.getItem('fashion_session_id');
      if (savedSessionId) {
        this.currentSessionId = savedSessionId;
        log('Loaded saved session ID:', savedSessionId);
      }
    } catch (error) {
      logError('Failed to load saved session:', error);
    }
  }

  async createSession(): Promise<LinUCBSession> {
    try {
      log('Creating new session...');
      const response = await this.makeRequest<LinUCBSession>('/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: await this.getUserId(),
          timestamp: new Date().toISOString(),
        }),
      });

      if (response.success && response.data) {
        this.currentSessionId = response.data.session_id;
        await AsyncStorage.setItem('fashion_session_id', this.currentSessionId);
        log('Session created successfully:', this.currentSessionId);
        return response.data;
      }

      throw new Error(response.error?.message || 'Failed to create session');
    } catch (error) {
      logError('Failed to create session:', error);
      throw this.handleError(error);
    }
  }

  async getSession(): Promise<LinUCBSession | null> {
    if (!this.currentSessionId) {
      return null;
    }

    try {
      const response = await this.makeRequest<LinUCBSession>(
        `/session/${this.currentSessionId}`
      );

      if (response.success && response.data) {
        return response.data;
      }

      return null;
    } catch (error) {
      logError('Failed to get session:', error);
      return null;
    }
  }

  // Recommendations
  async getRecommendation(
    sessionId?: string,
    preferences?: {
      minPrice?: number;
      maxPrice?: number;
      categories?: string[];
      colors?: string[];
      gender?: string;
    }
  ): Promise<LinUCBRecommendation> {
    const sid = sessionId || this.currentSessionId;
    if (!sid) {
      throw new Error('No active session. Please create a session first.');
    }

    try {
      const queryParams = new URLSearchParams();

      if (preferences?.minPrice) queryParams.append('minPrice', preferences.minPrice.toString());
      if (preferences?.maxPrice) queryParams.append('maxPrice', preferences.maxPrice.toString());
      if (preferences?.categories?.length) {
        preferences.categories.forEach(cat => queryParams.append('category', cat));
      }
      if (preferences?.colors?.length) {
        preferences.colors.forEach(color => queryParams.append('color', color));
      }
      if (preferences?.gender) queryParams.append('gender', preferences.gender);

      const url = `/recommend/${sid}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

      const response = await this.makeRequest<LinUCBRecommendation>(url);

      if (response.success && response.data) {
        return response.data;
      }

      throw new Error(response.error?.message || 'Failed to get recommendation');
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Feedback
  async sendFeedback(
    productId: string,
    action: 'like' | 'dislike' | 'love',
    sessionId?: string
  ): Promise<void> {
    const sid = sessionId || this.currentSessionId;
    if (!sid) {
      throw new Error('No active session. Please create a session first.');
    }

    try {
      const reward = this.getRewardFromAction(action);

      const feedback: LinUCBFeedback = {
        session_id: sid,
        product_id: productId,
        action,
        reward,
        timestamp: new Date().toISOString(),
      };

      const response = await this.makeRequest<void>('/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(feedback),
      });

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to send feedback');
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Batch Feedback
  async sendBatchFeedback(
    feedbackBatch: Array<{
      productId: string;
      action: 'like' | 'dislike' | 'love';
      timestamp?: string;
    }>,
    sessionId?: string
  ): Promise<{ processed: number; skipped: number; failed: number }> {
    const sid = sessionId || this.currentSessionId;
    if (!sid) {
      throw new Error('No active session. Please create a session first.');
    }

    try {
      const batchData = feedbackBatch.map(item => ({
        session_id: sid,
        product_id: item.productId,
        action: item.action,
        reward: this.getRewardFromAction(item.action),
        timestamp: item.timestamp || new Date().toISOString(),
      }));

      const response = await this.makeRequest<{ processed: number; skipped: number; failed: number }>(
        '/feedback/batch',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ feedbacks: batchData }),
        }
      );

      if (response.success && response.data) {
        return response.data;
      }

      throw new Error(response.error?.message || 'Failed to send batch feedback');
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Analytics
  async getAnalytics(sessionId?: string): Promise<LinUCBAnalytics> {
    const sid = sessionId || this.currentSessionId;
    if (!sid) {
      throw new Error('No active session. Please create a session first.');
    }

    try {
      const response = await this.makeRequest<LinUCBAnalytics>(`/analytics/${sid}`);

      if (response.success && response.data) {
        return response.data;
      }

      throw new Error(response.error?.message || 'Failed to get analytics');
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Utility Methods
  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<LinUCBAPIResponse<T>> {
    const url = getApiUrl(endpoint);
    log('Making API request to:', url);

    for (let attempt = 0; attempt < this.retryCount; attempt++) {
      try {
        log(`Attempt ${attempt + 1}: Starting request to ${url}`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          log(`Request timeout after ${this.timeout}ms, aborting...`);
          controller.abort();
        }, this.timeout);

        const requestOptions = {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...options.headers,
          },
          signal: controller.signal,
        };

        log('Request options:', requestOptions);

        const response = await fetch(url, requestOptions);

        clearTimeout(timeoutId);
        log(`Response received: ${response.status} ${response.statusText}`);

        // Handle different status codes appropriately
        if (response.status === 409) {
          // 409 Conflict means already processed - treat as success
          log('409 Conflict: Item already processed, treating as success');
          return {
            success: true,
            data: { message: 'Already processed' } as T,
            timestamp: new Date().toISOString(),
          };
        }

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const errorMessage = errorData.message || `HTTP ${response.status}: ${response.statusText}`;

          // Don't retry on client errors (400-499) except timeouts/network issues
          if (response.status >= 400 && response.status < 500) {
            log(`Client error ${response.status}, not retrying:`, errorMessage);
            return {
              success: false,
              error: {
                error: 'ClientError',
                message: errorMessage,
                details: { status: response.status, data: errorData },
              },
              timestamp: new Date().toISOString(),
            };
          }

          throw new Error(errorMessage);
        }

        const data = await response.json();
        log('API request successful:', { endpoint, data });
        return {
          success: true,
          data,
          timestamp: new Date().toISOString(),
        };
      } catch (error) {
        logError(`Attempt ${attempt + 1} failed:`, error);

        // Determine if we should retry this error
        const shouldRetry = this.shouldRetryError(error);

        if (attempt === this.retryCount - 1 || !shouldRetry) {
          // Final attempt or non-retryable error
          if (!shouldRetry) {
            log('Non-retryable error, stopping retries');
          }

          return {
            success: false,
            error: {
              error: shouldRetry ? 'NetworkError' : 'RequestError',
              message: error instanceof Error ? error.message : 'Unknown error occurred',
              details: error,
            },
            timestamp: new Date().toISOString(),
          };
        }

        // Only retry if it's a retryable error
        await this.delay(this.retryDelay * Math.pow(2, attempt));
      }
    }

    // This should never be reached, but TypeScript requires it
    return {
      success: false,
      error: {
        error: 'UnknownError',
        message: 'Unexpected error occurred',
      },
      timestamp: new Date().toISOString(),
    };
  }

  private shouldRetryError(error: any): boolean {
    // Don't retry AbortError (timeouts)
    if (error.name === 'AbortError') {
      return false;
    }

    // Don't retry TypeError (network connection issues - but these are usually final)
    if (error instanceof TypeError) {
      return true; // Network errors should be retried
    }

    // Don't retry client errors (400-499) - these are request/validation issues
    if (error instanceof Error && error.message.includes('HTTP 4')) {
      return false;
    }

    // Retry server errors (500+) and unknown network errors
    return true;
  }

  private getRewardFromAction(action: 'like' | 'dislike' | 'love'): number {
    switch (action) {
      case 'love': return 1.0;
      case 'like': return 0.5;
      case 'dislike': return 0.0;
      default: return 0.0;
    }
  }

  private async getUserId(): Promise<string> {
    try {
      let userId = await AsyncStorage.getItem('fashion_user_id');
      if (!userId) {
        userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('fashion_user_id', userId);
      }
      return userId;
    } catch (error) {
      return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
  }

  private handleError(error: any): Error {
    if (error instanceof Error) {
      return error;
    }
    return new Error('An unexpected error occurred');
  }

  private delay(ms: number): Promise<void> {
    if (isDevelopment()) {
      log(`Retrying after ${ms}ms delay...`);
    }
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Public getters
  get sessionId(): string | null {
    return this.currentSessionId;
  }

  // Clear session (for logout or reset)
  async clearSession(): Promise<void> {
    this.currentSessionId = null;
    await AsyncStorage.removeItem('fashion_session_id');
  }
}

// Singleton instance
export const fashionAPI = new FashionAPI();
export default fashionAPI;
