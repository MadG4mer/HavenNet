import { Dimensions, Platform } from 'react-native';

const { width, height } = Dimensions.get('window');

export const COLORS = {
    // Backgrounds
    deepBackground: '#0F111A', // Very dark blue/black
    softBackground: '#1A1D2D',

    // Glass Tints
    glassHigh: 'rgba(255, 255, 255, 0.15)',
    glassMedium: 'rgba(255, 255, 255, 0.10)',
    glassLow: 'rgba(255, 255, 255, 0.05)',
    glassBorder: 'rgba(255, 255, 255, 0.12)',

    // Accents (Liquid Gradients)
    neonViolet: '#B026FF',
    electricCyan: '#00F0FF',
    hotPink: '#FF2E93',
    brightBlue: '#4D61FC',

    // Text
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.65)',
    textTertiary: 'rgba(255, 255, 255, 0.45)',

    // Status
    success: '#32D74B',
    warning: '#FFD60A',
    error: '#FF453A',
};

export const GRADIENTS = {
    primary: ['#4D61FC', '#B026FF'] as const,
    secondary: ['#FF2E93', '#FF8F26'] as const,
    darkOverlay: ['rgba(15, 17, 26, 0.6)', 'rgba(15, 17, 26, 0.95)'] as const,
    glass: ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.02)'] as const,
};

export const METRICS = {
    width,
    height,
    padding: 20,
    radius: {
        s: 12,
        m: 20,
        l: 32,
        xl: 48,
    },
    spacing: {
        xs: 8,
        s: 16,
        m: 24,
        l: 32,
        xl: 48,
    },
};

export const TYPOGRAPHY = {
    h1: { fontSize: 34, fontWeight: '800' as const, letterSpacing: -0.5, color: COLORS.textPrimary },
    h2: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.3, color: COLORS.textPrimary },
    h3: { fontSize: 22, fontWeight: '600' as const, letterSpacing: -0.2, color: COLORS.textPrimary },
    bodyLarge: { fontSize: 17, color: COLORS.textSecondary, lineHeight: 24 },
    body: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 22 },
    caption: { fontSize: 13, color: COLORS.textTertiary },
};

export const SHADOWS = {
    glow: {
        shadowColor: COLORS.neonViolet,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
        elevation: 8,
    },
    glass: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
};
