import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { FadeInUp, FadeOutUp, useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SHADOWS } from '@/constants/Theme';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface LiquidToastProps {
    message: string;
    type: ToastType;
    onHide: () => void;
}

export const LiquidToast: React.FC<LiquidToastProps> = ({ message, type, onHide }) => {
    const translateY = useSharedValue(-100);

    useEffect(() => {
        translateY.value = withSpring(50, { damping: 12, stiffness: 100 });
        const timer = setTimeout(() => {
            translateY.value = withSpring(-150, { damping: 15 });
            setTimeout(onHide, 500);
        }, 3000);
        return () => clearTimeout(timer);
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
    }));

    const getIcon = () => {
        switch (type) {
            case 'success': return 'checkmark-circle';
            case 'error': return 'alert-circle';
            case 'warning': return 'warning';
            default: return 'information-circle';
        }
    };

    const getColor = () => {
        switch (type) {
            case 'success': return COLORS.success;
            case 'error': return COLORS.error;
            case 'warning': return COLORS.warning;
            default: return COLORS.electricCyan;
        }
    };

    return (
        <Animated.View style={[styles.container, animatedStyle]}>
            <BlurView intensity={40} tint="dark" style={styles.blur}>
                <View style={[styles.indicator, { backgroundColor: getColor() }]} />
                <Ionicons name={getIcon()} size={24} color={getColor()} />
                <Text style={styles.text}>{message}</Text>
            </BlurView>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        alignSelf: 'center',
        width: '90%',
        zIndex: 10000,
        ...SHADOWS.glow,
    },
    blur: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: 'rgba(20, 20, 30, 0.6)',
        gap: 12,
    },
    indicator: {
        width: 4,
        height: '120%',
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
    },
    text: {
        ...TYPOGRAPHY.body,
        color: '#fff',
        fontWeight: '600',
        flex: 1,
    },
});
