export const ENTITLEMENTS = {
    PREMIUM: 'premium',
    FOUNDING_FREE: 'founding_free',
} as const;

export const OFFERINGS = {
    DEFAULT: 'default',
    ANNUAL_PROMO: 'annual_promo',
} as const;

export const REVENUECAT_API_KEYS = {
    IOS: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY ?? '',
    ANDROID: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY ?? '',
} as const;
