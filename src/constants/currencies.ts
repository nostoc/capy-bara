export type CurrencyOption = {
    value: string;
    label: string;
    description: string;
};

type IntlWithSupportedValuesOf = typeof Intl & {
    supportedValuesOf?: (key: 'currency') => string[];
};

const FALLBACK_CURRENCY_CODES = [
    'AED', 'AFN', 'ALL', 'AMD', 'ANG', 'AOA', 'ARS', 'AUD', 'AWG', 'AZN',
    'BAM', 'BBD', 'BDT', 'BGN', 'BHD', 'BIF', 'BMD', 'BND', 'BOB', 'BOV',
    'BRL', 'BSD', 'BTN', 'BWP', 'BYN', 'BZD', 'CAD', 'CDF', 'CHE', 'CHF',
    'CHW', 'CLF', 'CLP', 'CNY', 'COP', 'COU', 'CRC', 'CUP', 'CVE', 'CZK',
    'DJF', 'DKK', 'DOP', 'DZD', 'EGP', 'ERN', 'ETB', 'EUR', 'FJD', 'FKP',
    'GBP', 'GEL', 'GHS', 'GIP', 'GMD', 'GNF', 'GTQ', 'GYD', 'HKD', 'HNL',
    'HTG', 'HUF', 'IDR', 'ILS', 'INR', 'IQD', 'IRR', 'ISK', 'JMD', 'JOD',
    'JPY', 'KES', 'KGS', 'KHR', 'KMF', 'KPW', 'KRW', 'KWD', 'KYD', 'KZT',
    'LAK', 'LBP', 'LKR', 'LRD', 'LSL', 'LYD', 'MAD', 'MDL', 'MGA', 'MKD',
    'MMK', 'MNT', 'MOP', 'MRU', 'MUR', 'MVR', 'MWK', 'MXN', 'MXV', 'MYR',
    'MZN', 'NAD', 'NGN', 'NIO', 'NOK', 'NPR', 'NZD', 'OMR', 'PAB', 'PEN',
    'PGK', 'PHP', 'PKR', 'PLN', 'PYG', 'QAR', 'RON', 'RSD', 'RUB', 'RWF',
    'SAR', 'SBD', 'SCR', 'SDG', 'SEK', 'SGD', 'SHP', 'SLE', 'SOS', 'SRD',
    'SSP', 'STN', 'SVC', 'SYP', 'SZL', 'THB', 'TJS', 'TMT', 'TND', 'TOP',
    'TRY', 'TTD', 'TWD', 'TZS', 'UAH', 'UGX', 'USD', 'USN', 'UYI', 'UYU',
    'UYW', 'UZS', 'VED', 'VES', 'VND', 'VUV', 'WST', 'XAF', 'XAG', 'XAU',
    'XBA', 'XBB', 'XBC', 'XBD', 'XCD', 'XDR', 'XOF', 'XPD', 'XPF', 'XPT',
    'XSU', 'XTS', 'XUA', 'YER', 'ZAR', 'ZMW', 'ZWG'
] as const;

function getCurrencyCodes(): string[] {
    const maybeIntl = Intl as IntlWithSupportedValuesOf;
    if (typeof maybeIntl.supportedValuesOf === 'function') {
        try {
            const runtimeCodes = maybeIntl.supportedValuesOf('currency');
            if (runtimeCodes.length > 0) {
                return runtimeCodes;
            }
        } catch {
            // Fall back to static ISO list when runtime APIs are missing.
        }
    }

    return [...FALLBACK_CURRENCY_CODES];
}

export function getCurrencyOptions(locale = 'en'): CurrencyOption[] {
    const displayNames =
        typeof Intl.DisplayNames === 'function'
            ? new Intl.DisplayNames([locale], { type: 'currency' })
            : null;

    return getCurrencyCodes()
        .map((code) => {
            const friendlyName = displayNames?.of(code)?.trim() ?? code;
            return {
                value: code,
                label: code,
                description: friendlyName,
            };
        })
        .sort((a, b) => a.label.localeCompare(b.label));
}
