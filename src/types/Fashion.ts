export interface FashionProduct {
  id: string;
  name: string;
  brand: string;
  price: number;
  imageUrl: string;
  category: string;
  color: string;
  // Keep these for API compatibility but don't display
  subcategory?: string;
  season?: string;
  gender?: string;
  description?: string;
  features?: number[]; // 26-dimensional feature vector for LinUCB
}

// Simplified display interface for UI components
export interface DisplayProduct {
  brand: string;
  price: string; // Formatted price like "$11.40"
  name: string;
  category: string;
  color: string;
  imageUrl: string;
}

export interface ProductMeta {
  totalProducts: number;
  categories: string[];
  priceRange: {
    min: number;
    max: number;
  };
}

export interface UserPreferences {
  priceRange: {
    min: number;
    max: number;
  };
  categories: string[];
  colors: string[];
  brands: string[];
  gender: string;
}

export interface SwipeAction {
  productId: string;
  action: 'like' | 'dislike' | 'love';
  timestamp: number;
  confidence?: number;
}

export interface UserSession {
  sessionId: string;
  userId?: string;
  startTime: number;
  preferences: UserPreferences;
  actions: SwipeAction[];
}

export interface StyleInsight {
  category: string;
  confidence: number;
  improvement: number;
  color: string;
  description: string;
}

export interface LearningProgress {
  totalInteractions: number;
  confidenceScore: number;
  learningRate: number;
  accuracy: number;
  stylePreferences: StyleInsight[];
}

// Utility function to transform product data for display
export const formatProductForDisplay = (product: FashionProduct): DisplayProduct => {
  return {
    brand: product.brand,
    price: `$${product.price.toFixed(2)}`,
    name: product.name,
    category: product.category,
    color: product.color,
    imageUrl: product.imageUrl,
  };
};

// Category mapping for simplified display names
export const getCategoryDisplayName = (category: string): string => {
  const categoryMap: { [key: string]: string } = {
    'Tops': 'Top',
    'Bottoms': 'Bottom',
    'Dresses': 'Dress',
    'Outerwear': 'Outerwear',
    'Skirts': 'Bottom',
    'Pants': 'Bottom',
    'Shorts': 'Bottom',
    'Jackets': 'Outerwear',
    'Coats': 'Outerwear',
    'Shirts': 'Top',
    'Blouses': 'Top',
    'T-Shirts': 'Top',
    'Sweaters': 'Top',
    'Hoodies': 'Top',
    'Jeans': 'Bottom',
    'Leggings': 'Bottom',
    'Trousers': 'Bottom',
  };

  return categoryMap[category] || category || 'Fashion';
};
