/**
 * Safe Image Loading System - Index
 *
 * This module provides a comprehensive solution for handling image loading issues
 * in the FashionSwipeAI app, specifically addressing:
 *
 * 1. Malformed image URLs from the backend
 * 2. URI parsing errors that crash React Native Image component
 * 3. Missing fallback systems for broken images
 * 4. Lack of error logging and monitoring
 *
 * Components:
 * - SafeImage: Drop-in replacement for React Native Image with validation and fallbacks
 * - Image validation utilities: URL sanitization and validation functions
 * - Error logging: Centralized logging for debugging and monitoring
 * - Placeholder assets: SVG-based fallback images for different scenarios
 *
 * Usage:
 * Replace all <Image source={{ uri: url }} /> with <SafeImage source={url} />
 */

export * from '../services/ImageErrorLogger';
export * from '../utils/imageUtils';
export * from '../utils/placeholderAssets';
export { default as SafeImage } from './ui/SafeImage';

// Re-export commonly used functions for convenience
export {
    extractCleanImageUrl,
    getFallbackStrategy, validateImageUrl
} from '../utils/imageUtils';

export {
    imageErrorLogger, logImageFallbackUsed, logImageLoadFailed,
    logImagePrefetchFailed,
    logImageSanitized, logImageValidationFailed
} from '../services/ImageErrorLogger';

export {
    CATEGORY_PLACEHOLDERS, FALLBACK_IMAGES, createTextPlaceholder, getBrandPlaceholder, getCategoryPlaceholder
} from '../utils/placeholderAssets';
