/**
 * Image URL validation and sanitization utilities
 * Handles malformed URLs, data URLs, and provides fallback strategies
 */

export interface ImageUrlValidationResult {
  isValid: boolean;
  sanitizedUrl?: string;
  fallbackReason?: string;
  urlType: 'http' | 'https' | 'data' | 'malformed' | 'empty';
}

/**
 * Validates and sanitizes image URLs for React Native Image component
 */
export const validateImageUrl = (url: string | null | undefined): ImageUrlValidationResult => {
  // Handle null, undefined, or empty strings
  if (!url || typeof url !== 'string' || url.trim().length === 0) {
    return {
      isValid: false,
      urlType: 'empty',
      fallbackReason: 'URL is empty or null'
    };
  }

  const trimmedUrl = url.trim();

  // Check for malformed data URLs (common issue from backend)
  if (trimmedUrl.includes('data:image') && !trimmedUrl.startsWith('data:image')) {
    // Example: "https://www.cupshe.comdata:image/gif;base64,..."
    const dataUrlMatch = trimmedUrl.match(/data:image\/[^;]+;base64,([A-Za-z0-9+/=]+)/);
    if (dataUrlMatch) {
      const sanitizedDataUrl = `data:image/jpeg;base64,${dataUrlMatch[1]}`;
      return {
        isValid: true,
        sanitizedUrl: sanitizedDataUrl,
        urlType: 'data',
        fallbackReason: 'Sanitized malformed data URL'
      };
    }

    return {
      isValid: false,
      urlType: 'malformed',
      fallbackReason: 'Malformed data URL format'
    };
  }

  // Handle pure data URLs
  if (trimmedUrl.startsWith('data:image')) {
    // Validate data URL format
    const dataUrlRegex = /^data:image\/[a-zA-Z0-9+.-]+;base64,([A-Za-z0-9+/=]+)$/;
    if (dataUrlRegex.test(trimmedUrl)) {
      return {
        isValid: true,
        sanitizedUrl: trimmedUrl,
        urlType: 'data'
      };
    }

    return {
      isValid: false,
      urlType: 'malformed',
      fallbackReason: 'Invalid data URL format'
    };
  }

  // Handle HTTP/HTTPS URLs
  if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) {
    try {
      const urlObj = new URL(trimmedUrl);

      // Additional validation for common issues
      if (!urlObj.hostname || urlObj.hostname.length === 0) {
        return {
          isValid: false,
          urlType: 'malformed',
          fallbackReason: 'Invalid hostname'
        };
      }

      // Check for suspicious patterns that might indicate corrupted URLs
      if (trimmedUrl.includes('data:image') || trimmedUrl.includes('base64')) {
        return {
          isValid: false,
          urlType: 'malformed',
          fallbackReason: 'URL contains suspicious data patterns'
        };
      }

      return {
        isValid: true,
        sanitizedUrl: trimmedUrl,
        urlType: trimmedUrl.startsWith('https://') ? 'https' : 'http'
      };
    } catch (error) {
      return {
        isValid: false,
        urlType: 'malformed',
        fallbackReason: 'Invalid URL format'
      };
    }
  }

  // Handle URLs missing protocol
  if (trimmedUrl.includes('.') && !trimmedUrl.includes(' ')) {
    try {
      const urlWithProtocol = `https://${trimmedUrl}`;
      const urlObj = new URL(urlWithProtocol);

      if (urlObj.hostname && urlObj.hostname.length > 0) {
        return {
          isValid: true,
          sanitizedUrl: urlWithProtocol,
          urlType: 'https',
          fallbackReason: 'Added missing HTTPS protocol'
        };
      }
    } catch (error) {
      // Fall through to malformed case
    }
  }

  return {
    isValid: false,
    urlType: 'malformed',
    fallbackReason: 'Unrecognized URL format'
  };
};

/**
 * Extracts clean image URL from potentially corrupted backend data
 */
export const extractCleanImageUrl = (productData: any): string | null => {
  // Try multiple possible image URL fields
  const possibleUrls = [
    productData?.image,
    productData?.imageUrl,
    productData?.urls?.image,
    productData?.urls?.primary,
    productData?.img,
    productData?.photo
  ];

  for (const url of possibleUrls) {
    if (!url) continue;

    const validation = validateImageUrl(url);
    if (validation.isValid) {
      return validation.sanitizedUrl!;
    }
  }

  return null;
};

/**
 * Determines appropriate fallback strategy based on product data
 */
export const getFallbackStrategy = (product: any): 'brand' | 'category' | 'generic' => {
  if (product?.brand && typeof product.brand === 'string' && product.brand.trim().length > 0) {
    return 'brand';
  }

  if (product?.category && typeof product.category === 'string' && product.category.trim().length > 0) {
    return 'category';
  }

  return 'generic';
};

/**
 * Logs image URL issues for debugging and monitoring
 */
export const logImageUrlIssue = (
  productId: string,
  originalUrl: string,
  validation: ImageUrlValidationResult,
  action: 'validation_failed' | 'fallback_used' | 'sanitized'
) => {
  const logData = {
    timestamp: new Date().toISOString(),
    productId,
    originalUrl: originalUrl?.substring(0, 100) + (originalUrl && originalUrl.length > 100 ? '...' : ''),
    urlType: validation.urlType,
    fallbackReason: validation.fallbackReason,
    action,
    sanitizedUrl: validation.sanitizedUrl
      ? validation.sanitizedUrl.substring(0, 100) + (validation.sanitizedUrl.length > 100 ? '...' : '')
      : undefined
  };

  console.warn('SafeImage URL Issue:', logData);

  // In production, this could be sent to a logging service
  // analytics.track('image_url_issue', logData);
};
