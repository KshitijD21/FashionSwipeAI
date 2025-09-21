/**
 * Fallback image assets and utilities
 * Provides default images for different failure scenarios
 */

// Base64 encoded 1x1 transparent pixel for emergency fallback
export const TRANSPARENT_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

// Default fashion placeholder images (you can replace these with actual assets)
export const FALLBACK_IMAGES = {
  // Generic fashion placeholder
  generic: 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f5f5f5"/>
      <text x="100" y="100" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="40" fill="#999">
        👔
      </text>
      <text x="100" y="140" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#666">
        Fashion Item
      </text>
    </svg>
  `),

  // Loading placeholder
  loading: 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f8f8f8"/>
      <circle cx="100" cy="100" r="20" fill="none" stroke="#ccc" stroke-width="2" stroke-dasharray="31.416" stroke-dashoffset="31.416">
        <animate attributeName="stroke-dasharray" dur="2s" values="0 31.416;15.708 15.708;0 31.416" repeatCount="indefinite"/>
        <animate attributeName="stroke-dashoffset" dur="2s" values="0;-15.708;-31.416" repeatCount="indefinite"/>
      </circle>
      <text x="100" y="140" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#666">
        Loading...
      </text>
    </svg>
  `),

  // Error placeholder
  error: 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#fafafa"/>
      <text x="100" y="100" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="40" fill="#ddd">
        📷
      </text>
      <text x="100" y="140" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#999">
        Image not available
      </text>
    </svg>
  `)
};

// Category-specific placeholder images
export const CATEGORY_PLACEHOLDERS = {
  'tops': 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f5f5f5"/>
      <text x="100" y="100" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="40" fill="#999">👕</text>
      <text x="100" y="140" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#666">Top</text>
    </svg>
  `),

  'dresses': 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f5f5f5"/>
      <text x="100" y="100" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="40" fill="#999">👗</text>
      <text x="100" y="140" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#666">Dress</text>
    </svg>
  `),

  'shoes': 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f5f5f5"/>
      <text x="100" y="100" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="40" fill="#999">👟</text>
      <text x="100" y="140" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#666">Shoes</text>
    </svg>
  `),

  'jackets': 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f5f5f5"/>
      <text x="100" y="100" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="40" fill="#999">🧥</text>
      <text x="100" y="140" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#666">Jacket</text>
    </svg>
  `),

  'accessories': 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f5f5f5"/>
      <text x="100" y="100" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="40" fill="#999">👜</text>
      <text x="100" y="140" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#666">Accessory</text>
    </svg>
  `)
};

/**
 * Gets appropriate placeholder image based on product category
 */
export const getCategoryPlaceholder = (category?: string): string => {
  if (!category) return FALLBACK_IMAGES.generic;

  const categoryLower = category.toLowerCase();

  if (categoryLower.includes('shirt') || categoryLower.includes('top') || categoryLower.includes('blouse')) {
    return CATEGORY_PLACEHOLDERS.tops;
  }

  if (categoryLower.includes('dress')) {
    return CATEGORY_PLACEHOLDERS.dresses;
  }

  if (categoryLower.includes('shoe') || categoryLower.includes('boot') || categoryLower.includes('sneaker')) {
    return CATEGORY_PLACEHOLDERS.shoes;
  }

  if (categoryLower.includes('jacket') || categoryLower.includes('coat') || categoryLower.includes('blazer')) {
    return CATEGORY_PLACEHOLDERS.jackets;
  }

  if (categoryLower.includes('bag') || categoryLower.includes('purse') || categoryLower.includes('accessory') ||
      categoryLower.includes('jewelry') || categoryLower.includes('watch') || categoryLower.includes('hat')) {
    return CATEGORY_PLACEHOLDERS.accessories;
  }

  return FALLBACK_IMAGES.generic;
};

/**
 * Gets brand-specific placeholder (can be extended with actual brand logos)
 */
export const getBrandPlaceholder = (brand?: string): string => {
  // For now, return generic placeholder
  // In the future, you could add brand-specific placeholder logic here
  return FALLBACK_IMAGES.generic;
};

/**
 * Creates a placeholder image with custom text
 */
export const createTextPlaceholder = (text: string, icon: string = '📷'): string => {
  const encodedText = text.length > 20 ? text.substring(0, 17) + '...' : text;

  return 'data:image/svg+xml;base64,' + btoa(`
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f5f5f5"/>
      <text x="100" y="85" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="40" fill="#999">
        ${icon}
      </text>
      <text x="100" y="130" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="12" fill="#666">
        ${encodedText}
      </text>
    </svg>
  `);
};
