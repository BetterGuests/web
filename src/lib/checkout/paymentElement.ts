import type { StripePaymentElementOptions } from '@stripe/stripe-js';

export const PAYMENT_ELEMENT_OPTIONS: StripePaymentElementOptions = {
	layout: { type: 'accordion', defaultCollapsed: false, spacedAccordionItems: true },
	paymentMethodOrder: ['card', 'klarna', 'afterpay_clearpay'],
	wallets: { applePay: 'auto', googlePay: 'auto', link: 'never' }
};
