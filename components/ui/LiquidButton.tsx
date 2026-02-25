import React from 'react';
import { Text, StyleSheet, Pressable, ActivityIndicator, ViewStyle } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withTiming,
    interpolateColor
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { COLORS, GRADIENTS, METRICS, TYPOGRAPHY } from '@/constants/Theme';

interface LiquidButtonProps {
    title: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    style?: ViewStyle;
    variant?: 'primary' | 'secondary' | 'glass';
}

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

export const LiquidButton: React.FC<LiquidButtonProps> = ({
    title,
    onPress,
    loading = false,
    disabled = false,
    style,
    variant = 'primary',
}) => {
    const scale = useSharedValue(1);
    const opacity = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ scale: scale.value }],
            opacity: opacity.value,
        };
    });

    const handlePressIn = () => {
        if (disabled || loading) return;
        scale.value = withSpring(0.96, { damping: 10, stiffness: 300 });
        opacity.value = withTiming(0.9, { duration: 100 });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };

    const handlePressOut = () => {
        if (disabled || loading) return;
        scale.value = withSpring(1, { damping: 12, stiffness: 300 });
        opacity.value = withTiming(1, { duration: 100 });
    };

    const getColors = () => {
        if (disabled) return ['#555', '#444'] as const;
        if (variant === 'secondary') return GRADIENTS.secondary;
        if (variant === 'glass') return GRADIENTS.glass;
        return GRADIENTS.primary;
    };

    return (
        <Pressable
            onPress={onPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading}
            style={[styles.container, style]}
        >
            <Animated.View style={[styles.animatedWrap, animatedStyle]}>
                <AnimatedLinearGradient
                    colors={getColors()}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.gradient}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={[styles.text, variant === 'glass' && styles.textGlass]}>{title}</Text>
                    )}
                </AnimatedLinearGradient>
            </Animated.View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
        shadowColor: COLORS.neonViolet,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    animatedWrap: {
        width: '100%',
        borderRadius: METRICS.radius.l,
        overflow: 'hidden',
    },
    gradient: {
        paddingVertical: 18,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: METRICS.radius.l,
    },
    text: {
        ...TYPOGRAPHY.h3,
        fontSize: 17,
        color: '#fff',
        letterSpacing: 0.5,
    },
    textGlass: {
        color: COLORS.electricCyan,
    }
});
