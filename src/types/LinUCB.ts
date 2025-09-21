export interface LinUCBSession {
  session_id: string;
  created_at: string;
  num_interactions: number;
}

export interface LinUCBRecommendation {
  product_id: string;
  confidence: number;
  features: number[];
  expected_reward: number;
  product: {
    product_id: string;
    id?: string; // Keep for backwards compatibility
    name: string;
    brand: string;
    price: number;
    image_url: string;
    category: string;
    subcategory: string;
    color: string;
    season: string;
    gender: string;
    description?: string;
  };
}

export interface LinUCBFeedback {
  session_id: string;
  product_id: string;
  action: 'like' | 'dislike' | 'love';
  reward: number;
  timestamp: string;
}

export interface LinUCBAnalytics {
  session_id: string;
  total_interactions: number;
  accuracy_score: number;
  learning_progress: number;
  confidence_metrics: {
    average: number;
    trend: number;
    variance: number;
  };
  preference_insights: {
    top_categories: Array<{
      category: string;
      preference_score: number;
      confidence: number;
    }>;
    color_preferences: Array<{
      color: string;
      preference_score: number;
      interactions: number;
    }>;
    price_sensitivity: {
      preferred_range: [number, number];
      elasticity: number;
    };
  };
  learning_curve: Array<{
    interaction: number;
    accuracy: number;
    confidence: number;
    timestamp: string;
  }>;
}

export interface LinUCBError {
  error: string;
  message: string;
  code?: number;
  details?: any;
}

export interface LinUCBAPIResponse<T> {
  success: boolean;
  data?: T;
  error?: LinUCBError;
  timestamp: string;
}
