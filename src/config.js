// Store settings. The brand name, contact details and prices are placeholders until the client decides.
export const config = {
  port: Number(process.env.PORT) || 3100,
  brand: process.env.BRAND_NAME || 'ARGENTUM',
  tagline: { en: '925 Sterling Silver Jewelry', tr: '925 Ayar Gümüş Takı' },
  email: process.env.STORE_EMAIL || 'info@example.com',
  phone: process.env.STORE_PHONE || '+90 000 000 00 00',
  whatsapp: process.env.STORE_WHATSAPP || '',
  defaultLang: 'en',
  langs: ['en', 'tr'],
  // Catalog prices are stored in USD and shown in the visitor's currency.
  currencies: {
    USD: { symbol: '$', rate: 1, before: true },
    EUR: { symbol: '€', rate: Number(process.env.RATE_EUR) || 0.92, before: true },
    GBP: { symbol: '£', rate: Number(process.env.RATE_GBP) || 0.79, before: true },
    TRY: { symbol: '₺', rate: Number(process.env.RATE_TRY) || 34, before: false },
  },
  defaultCurrency: 'USD',
  freeShippingFrom: 75, // USD
  shippingFee: 9.9, // USD, below the free-shipping threshold
  returnDays: 30,
};
