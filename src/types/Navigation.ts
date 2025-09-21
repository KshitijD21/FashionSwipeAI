import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { UserPreferences } from './Fashion';

export type RootStackParamList = {
  Welcome: undefined;
  Swipe: {
    sessionId?: string;
    preferences?: UserPreferences;
  };
  Insights: {
    sessionId: string;
  };
  Settings: {
    preferences?: UserPreferences;
    onSave?: (preferences: UserPreferences) => void;
  };
};

export type WelcomeScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Welcome'
>;

export type SwipeScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Swipe'
>;

export type InsightsScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Insights'
>;

export type SettingsScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Settings'
>;

export type WelcomeScreenRouteProp = RouteProp<RootStackParamList, 'Welcome'>;
export type SwipeScreenRouteProp = RouteProp<RootStackParamList, 'Swipe'>;
export type InsightsScreenRouteProp = RouteProp<RootStackParamList, 'Insights'>;
export type SettingsScreenRouteProp = RouteProp<RootStackParamList, 'Settings'>;

export interface NavigationProps {
  navigation: any;
  route: any;
}

export interface ScreenTransition {
  cardStyleInterpolator: any;
  gestureEnabled: boolean;
  animationEnabled: boolean;
}

export interface StackAnimationConfig {
  animation: 'spring' | 'timing';
  config: {
    stiffness?: number;
    damping?: number;
    mass?: number;
    overshootClamping?: boolean;
    restDisplacementThreshold?: number;
    restSpeedThreshold?: number;
    duration?: number;
    easing?: any;
  };
}
