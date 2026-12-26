import type { CheckoutLineKind, CheckoutQuote } from '#lib/api/checkoutQuoteParsing.ts';

export interface ShownLine {
	readonly key: string;
	readonly kind: CheckoutLineKind;
	readonly label: string;
	readonly amount: string;
}

export interface ShownQuote {
	readonly lines: readonly ShownLine[];
	readonly totalLabel: string;
	readonly total: string;
}

export function formatCheckoutCents(cents: number, currency: string): string {
	return (cents / 100).toLocaleString('en-US', {
		style: 'currency',
		currency,
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

export function shownCheckoutQuote({ lines, currency, totalCents }: CheckoutQuote): ShownQuote {
	return {
		lines: lines
			.filter((line) => line.amountCents !== 0)
			.map((line, index) => ({
				key: `${index}:${line.kind}:${line.label}`,
				kind: line.kind,
				label: line.label,
				amount: formatCheckoutCents(
					line.kind === 'discount' ? -Math.abs(line.amountCents) : line.amountCents,
					currency
				)
			})),
		totalLabel: `Total ${currency}`,
		total: formatCheckoutCents(totalCents, currency)
	};
}
