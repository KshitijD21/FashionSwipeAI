// Environment configuration with fallbacks
// Note: In Expo/React Native, environment variables are handled differently than Node.js
// For production apps, use Expo Constants or a secure config service

import {
    API_BASE_URL,
    API_RETRY_COUNT,
    API_RETRY_DELAY,
    API_TIMEOUT,
    DEBUG_MODE,
    ENABLE_ANALYTICS,
} from '@env';

interface AppConfig {
  api: {
    baseUrl: string;
    timeout: number;
    retryCount: number;
    retryDelay: number;
  };
  app: {
    env: 'development' | 'staging' | 'production';
    debugMode: boolean;
    enableAnalytics: boolean;
  };
  ml: {
    confidenceThreshold: number;
    preloadCardsCount: number;
    swipeThreshold: number;
  };
  features: {
    enableHapticFeedback: boolean;
    enableParticleEffects: boolean;
    enableGlassmorphism: boolean;
    enableRealTimeLearning: boolean;
  };
  performance: {
    animationDuration: number;
    springTension: number;
    springFriction: number;
  };
  linucb: {
    alpha: number;
    featureDimension: number;
    explorationRate: number;
  };
}

// Default configuration with fallbacks
const defaultConfig: AppConfig = {
  api: {
    baseUrl: 'http://10.153.123.55:3001/api',
    timeout: 10000,
    retryCount: 3,
    retryDelay: 1000,
  },
  app: {
    env: 'development',
    debugMode: __DEV__,
    enableAnalytics: false,
  },
  ml: {
    confidenceThreshold: 0.5,
    preloadCardsCount: 3,
    swipeThreshold: 0.4,
  },
  features: {
    enableHapticFeedback: true,
    enableParticleEffects: true,
    enableGlassmorphism: true,
    enableRealTimeLearning: true,
  },
  performance: {
    animationDuration: 300,
    springTension: 100,
    springFriction: 8,
  },
  linucb: {
    alpha: 1.0,
    featureDimension: 26,
    explorationRate: 0.1,
  },
};

// Environment-specific overrides
const getEnvironmentConfig = (): Partial<AppConfig> => {
  // Use imported environment variables from @env
  const apiBaseUrl = API_BASE_URL || 'http://10.153.123.55:3001/api';
  const env = __DEV__ ? 'development' : 'production';

  if (env === 'development') {
    return {
      api: {
        ...defaultConfig.api,
        baseUrl: apiBaseUrl,
        timeout: Number(API_TIMEOUT) || defaultConfig.api.timeout,
        retryCount: Number(API_RETRY_COUNT) || defaultConfig.api.retryCount,
        retryDelay: Number(API_RETRY_DELAY) || defaultConfig.api.retryDelay,
      },
      app: {
        ...defaultConfig.app,
        debugMode: DEBUG_MODE === 'true' || true,
        enableAnalytics: ENABLE_ANALYTICS === 'true' || false,
      },
    };
  }  if (env === 'production') {
    return {
      api: {
        ...defaultConfig.api,
        baseUrl: 'https://api.fashionai.com/api',
      },
      app: {
        ...defaultConfig.app,
        env: 'production',
        debugMode: false,
        enableAnalytics: true,
      },
      features: {
        ...defaultConfig.features,
        // Disable some heavy features in production for performance
        enableParticleEffects: false,
      },
    };
  }

  return {};
};

// Merge default config with environment-specific overrides
const envConfig = getEnvironmentConfig();
export const Config: AppConfig = {
  ...defaultConfig,
  ...envConfig,
  api: { ...defaultConfig.api, ...envConfig.api },
  app: { ...defaultConfig.app, ...envConfig.app },
  ml: { ...defaultConfig.ml, ...envConfig.ml },
  features: { ...defaultConfig.features, ...envConfig.features },
  performance: { ...defaultConfig.performance, ...envConfig.performance },
  linucb: { ...defaultConfig.linucb, ...envConfig.linucb },
};

// Debug log the API URL being used
if (__DEV__) {
  console.log('[Config] Using API Base URL:', Config.api.baseUrl);
  console.log('[Config] Environment API_BASE_URL:', API_BASE_URL);
}

// Helper functions
export const isProduction = () => Config.app.env === 'production';
export const isDevelopment = () => Config.app.env === 'development';
export const isDebugMode = () => Config.app.debugMode;

// API URL helpers
export const getApiUrl = (endpoint: string = '') => {
  const baseUrl = Config.api.baseUrl.endsWith('/')
    ? Config.api.baseUrl.slice(0, -1)
    : Config.api.baseUrl;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${cleanEndpoint}`;
};

// Logging helper
export const log = (message: string, ...args: any[]) => {
  if (Config.app.debugMode) {
    console.log(`[FashionAI] ${message}`, ...args);
  }
};

export const logError = (message: string, error?: any) => {
  if (Config.app.debugMode) {
    console.error(`[FashionAI Error] ${message}`, error);
  }
};

export default Config;
