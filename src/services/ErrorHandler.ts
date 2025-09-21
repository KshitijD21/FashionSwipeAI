import { log, logError } from '../config';

export class ErrorHandler {
  /**
   * Determine if an error should be shown to the user or handled silently
   */
  static shouldShowToUser(error: any, context: 'foreground' | 'background' = 'foreground'): boolean {
    // Background operations should never show errors to users
    if (context === 'background') {
      return false;
    }
    
    // Don't show 409 conflicts - they're not user errors
    if (error instanceof Error && error.message.includes('already processed')) {
      return false;
    }
    
    // Don't show 404 session errors - auto-handle them
    if (error instanceof Error && error.message.includes('404')) {
      return false;
    }
    
    // Show other errors to user in foreground operations
    return true;
  }
  
  /**
   * Determine if an operation should be retried
   */
  static shouldRetry(error: any, attemptNumber: number, maxAttempts: number = 3): boolean {
    if (attemptNumber >= maxAttempts) {
      return false;
    }
    
    // Don't retry validation errors (400s)
    if (error instanceof Error && error.message.includes('400')) {
      return false;
    }
    
    // Don't retry conflicts (409s) - they're already processed
    if (error instanceof Error && error.message.includes('already processed')) {
      return false;
    }
    
    // Don't retry not found errors (404s)
    if (error instanceof Error && error.message.includes('404')) {
      return false;
    }
    
    // Retry network errors and 500s
    return true;
  }
  
  /**
   * Log error appropriately based on type and context
   */
  static logError(error: any, context: string, operation: 'foreground' | 'background' = 'foreground'): void {
    if (operation === 'background') {
      // More subtle logging for background operations
      if (error instanceof Error && error.message.includes('already processed')) {
        log(`${context}: Item already processed (409) - skipping`);
      } else if (error instanceof Error && error.message.includes('404')) {
        log(`${context}: Resource not found (404) - will handle appropriately`);
      } else {
        logError(`${context}:`, error);
      }
    } else {
      // Full error logging for foreground operations
      logError(`${context}:`, error);
    }
  }
  
  /**
   * Get user-friendly error message
   */
  static getUserMessage(error: any): string {
    if (error instanceof Error && error.message.includes('network')) {
      return 'Network connection issue. Please check your internet connection.';
    }
    
    if (error instanceof Error && error.message.includes('timeout')) {
      return 'Request timed out. Please try again.';
    }
    
    return 'Something went wrong. Please try again.';
  }
}

export default ErrorHandler;