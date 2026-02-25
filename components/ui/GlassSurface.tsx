import React from 'react';
import { View, StyleSheet, ViewStyle, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, METRICS } from '@/constants/Theme';

interface GlassSurfaceProps {
    children?: React.ReactNode;
    style?: ViewStyle;
    intensity?: number; // 0-100
    contentContainerStyle?: ViewStyle;
    blurTint?: 'light' | 'dark' | 'default';
}

export const GlassSurface: React.FC<GlassSurfaceProps> = ({
    children,
    style,
    intensity = 50,
    contentContainerStyle,
    blurTint = 'dark',
}) => {
    const isAndroid = Platform.OS === 'android';

    // Android BlurView support can be spotty in Expo Go without config plugins. 
    // We fall back to a semi-transparent gradient if needed, but modern Expo Go supports basic Blur.
    // For safety and performance, we layer a gradient over the blur.

    return (
        <View style={[styles.container, style]}>
            <View style={styles.overflowHidden}>
                <BlurView
                    intensity={intensity}
                    tint={blurTint}
                    style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                    colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.01)']}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                />

                {/* Subtle Border Gradient/Stroke could be added here */}
                <View style={styles.contentContainer}>
                    <View style={contentContainerStyle}>
                        {children}
                    </View>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        borderRadius: METRICS.radius.m,
        borderWidth: 1,
        borderColor: COLORS.glassBorder,
        backgroundColor: 'transparent',
        overflow: 'hidden', // Essential for BlurView to respect border radius on iOS
    },
    overflowHidden: {
        flex: 1,
        borderRadius: METRICS.radius.m,
        overflow: 'hidden',
    },
    contentContainer: {
        flex: 1,
        padding: METRICS.padding,
    },
});
