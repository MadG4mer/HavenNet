import React, { useState } from 'react';
import { View, TextInput, StyleSheet, Text, TextInputProps } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, METRICS, TYPOGRAPHY } from '@/constants/Theme';

interface GlassInputProps extends TextInputProps {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    error?: string;
}

export const GlassInput: React.FC<GlassInputProps> = ({
    label,
    icon,
    error,
    style,
    value,
    ...props
}) => {
    const [isFocused, setIsFocused] = useState(false);
    const focusProgress = useSharedValue(0);

    const handleFocus = () => {
        setIsFocused(true);
        focusProgress.value = withTiming(1, { duration: 200 });
    };

    const handleBlur = () => {
        setIsFocused(false);
        focusProgress.value = withTiming(0, { duration: 200 });
    };

    const containerStyle = useAnimatedStyle(() => {
        return {
            borderColor: withTiming(isFocused ? COLORS.electricCyan : COLORS.glassBorder),
            backgroundColor: withTiming(isFocused ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)'),
        };
    });

    return (
        <View style={styles.wrapper}>
            <Text style={styles.label}>{label}</Text>

            <Animated.View style={[styles.container, containerStyle, error ? styles.errorBorder : {}]}>
                <Ionicons
                    name={icon}
                    size={20}
                    color={isFocused ? COLORS.electricCyan : COLORS.textTertiary}
                    style={styles.icon}
                />
                <TextInput
                    style={styles.input}
                    placeholderTextColor={COLORS.textTertiary}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    value={value}
                    {...props}
                />
            </Animated.View>

            {error && (
                <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle" size={14} color={COLORS.error} />
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        marginBottom: METRICS.spacing.m,
    },
    label: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginBottom: 8,
        marginLeft: 4,
        fontWeight: '600',
    },
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 56,
        borderRadius: METRICS.radius.m,
        borderWidth: 1,
        paddingHorizontal: 16,
        borderColor: COLORS.glassBorder, // Default border for initial render
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: COLORS.textPrimary,
        height: '100%',
    },
    icon: {
        marginRight: 12,
    },
    errorBorder: {
        borderColor: COLORS.error,
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
        marginLeft: 4,
    },
    errorText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.error,
        marginLeft: 4,
    }
});
