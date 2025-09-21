import React, { useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { Theme } from '../theme';
import { WelcomeScreenNavigationProp } from '../types/Navigation';

interface WelcomeScreenProps {
  navigation: WelcomeScreenNavigationProp;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ navigation }) => {
  const logoScale = useSharedValue(0);
  const logoOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(50);
  const titleOpacity = useSharedValue(0);
  const buttonOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(0.8);

  useEffect(() => {
    // Staggered entrance animations
    logoScale.value = withSpring(1, { damping: 15, stiffness: 100 });
    logoOpacity.value = withTiming(1, { duration: 800 });
    
    titleTranslateY.value = withDelay(200, withSpring(0));
    titleOpacity.value = withDelay(200, withTiming(1, { duration: 600 }));
    
    buttonScale.value = withDelay(800, withSpring(1));
    buttonOpacity.value = withDelay(800, withTiming(1, { duration: 400 }));
  }, []);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const titleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: titleTranslateY.value }],
    opacity: titleOpacity.value,
  }));

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
    opacity: buttonOpacity.value,
  }));

  const handleGetStarted = () => {
    navigation.navigate('Swipe', {});
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={Theme.colors.primary} />
      <LinearGradient
        colors={[Theme.colors.primary, Theme.colors.secondary, Theme.colors.primary]}
        style={styles.container}
      >
        {/* Logo Section */}
        <Animated.View style={[styles.logoSection, logoAnimatedStyle]}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoIcon}>👗</Text>
          </View>
        </Animated.View>

        {/* Title Section */}
        <Animated.View style={[styles.titleSection, titleAnimatedStyle]}>
          <Text style={styles.title}>Fashion AI</Text>
          <Text style={styles.subtitle}>
            Discover your perfect style with personalized recommendations
          </Text>
        </Animated.View>

        {/* Action Button */}
        <Animated.View style={[styles.buttonSection, buttonAnimatedStyle]}>
          <TouchableOpacity 
            style={styles.getStartedButton}
            onPress={handleGetStarted}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={Theme.colors.gradients.primary}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonText}>Start Swiping</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.xl,
  },

  logoSection: {
    alignItems: 'center',
    marginBottom: Theme.spacing['4xl'],
  },

  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },

  logoIcon: {
    fontSize: 48,
    textAlign: 'center',
  },

  titleSection: {
    alignItems: 'center',
    marginBottom: Theme.spacing['4xl'],
  },

  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: Theme.colors.text,
    textAlign: 'center',
    marginBottom: Theme.spacing.md,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  subtitle: {
    fontSize: 18,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 26,
    maxWidth: 300,
  },

  buttonSection: {
    width: '100%',
    alignItems: 'center',
  },

  getStartedButton: {
    width: '80%',
    borderRadius: Theme.borderRadius.lg,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },

  buttonGradient: {
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text,
    textAlign: 'center',
  },
});