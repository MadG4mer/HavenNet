import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { COLORS, METRICS, TYPOGRAPHY } from '@/constants/Theme';

interface GenderSelectorProps {
    value: string;
    onChange: (value: string) => void;
}

const OPTIONS = [
    { label: 'Male', value: 'male' },
    { label: 'Female', value: 'female' },
    { label: 'Other', value: 'other' },
];

export const GenderSelector: React.FC<GenderSelectorProps> = ({ value, onChange }) => {
    return (
        <View style={styles.container}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.selectorBg}>
                {OPTIONS.map((option) => {
                    const isSelected = value === option.value;
                    return (
                        <Pressable
                            key={option.value}
                            onPress={() => onChange(option.value)}
                            style={[
                                styles.option,
                                isSelected && styles.selectedOption
                            ]}
                        >
                            <Text style={[
                                styles.optionText,
                                isSelected && styles.selectedText
                            ]}>
                                {option.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: METRICS.spacing.m,
    },
    label: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginBottom: 8,
        marginLeft: 4,
        fontWeight: '600',
    },
    selectorBg: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: METRICS.radius.m,
        padding: 4,
        borderWidth: 1,
        borderColor: COLORS.glassBorder,
        height: 56,
    },
    option: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: METRICS.radius.s,
    },
    selectedOption: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    optionText: {
        ...TYPOGRAPHY.caption,
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textTertiary,
    },
    selectedText: {
        color: COLORS.textPrimary,
    }
});
