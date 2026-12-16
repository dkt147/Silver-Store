// Store settings. The brand name, contact details and prices are placeholders until the client decides.
export const config = {
  port: Number(process.env.PORT) || 3100,
  brand: process.env.BRAND_NAME || 'ARGENTUM',
  tagline: { en: '925 Sterling Silver Jewelry', tr: '925 Ayar Gümüş Takı' },
  email: process.env.STORE_EMAIL || 'info@example.com',
  phone: process.env.STORE_PHONE || '+90 000 000 00 00',
  whatsapp: process.env.STORE_WHATSAPP || '',
  // Company details for the contact and legal pages (placeholders until the client sends them).
  company: process.env.COMPANY_NAME || '[Şirket unvanı]',
  address: process.env.COMPANY_ADDRESS || '[Açık adres]',
  taxOffice: process.env.COMPANY_TAX_OFFICE || '[Vergi dairesi]',
  taxNo: process.env.COMPANY_TAX_NO || '[Vergi no]',
  mersis: process.env.COMPANY_MERSIS || '[MERSİS no]',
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
  // Example installment surcharges for the checkout design; real rates come from the payment provider.
  installmentRates: { 1: 0, 2: 0.03, 3: 0.045, 6: 0.085, 9: 0.12 },
  // Payment methods that can actually place an order today. Card / cash on delivery need a provider first.
  livePayments: ['transfer'],
};
