import type { CheckoutLineKind, CheckoutQuote } from '#lib/api/checkoutQuoteParsing.ts';
import { nightsCount, stayLine } from '#lib/stays/quote.ts';

export interface ShownLine {
	readonly key: string;
	readonly kind: CheckoutLineKind;
	readonly label: string;
	readonly amount: string;
}

export interface ShownNight {
	readonly date: string;
	readonly label: string;
	readonly amount: string;
}

export interface ShownQuote {
	readonly lines: readonly ShownLine[];
	readonly nights: readonly ShownNight[];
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

function nightLabel(date: string): string {
	return new Date(`${date}T00:00`).toLocaleDateString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric'
	});
}

function stayLabel(
	label: string,
	amountCents: number,
	nightlyCents: readonly number[],
	stayNights: number,
	money: (cents: number) => string
): string {
	const [first] = nightlyCents;
	if (first !== undefined && nightlyCents.every((price) => price === first)) {
		return stayLine(first, amountCents, nightlyCents.length, money);
	}
	if (nightlyCents.length || stayNights < 2) return label;
	return `${nightsCount(stayNights)}, about ${money(Math.round(amountCents / stayNights))} a night`;
}

export function shownCheckoutQuote(
	{ lines, nights = [], currency, totalCents }: CheckoutQuote,
	stayNights = 0
): ShownQuote {
	const money = (cents: number) => formatCheckoutCents(cents, currency);
	const nightlyCents = nights.map((night) => night.amountCents);
	const varies = nightlyCents.some((price) => price !== nightlyCents[0]);
	return {
		nights: varies
			? nights.map((night) => ({
					date: night.date,
					label: nightLabel(night.date),
					amount: money(night.amountCents)
				}))
			: [],
		lines: lines
			.filter((line) => line.amountCents !== 0)
			.map((line, index) => ({
				key: `${index}:${line.kind}:${line.label}`,
				kind: line.kind,
				label:
					line.kind === 'stay'
						? stayLabel(line.label, line.amountCents, nightlyCents, stayNights, money)
						: line.label,
				amount: formatCheckoutCents(
					line.kind === 'discount' ? -Math.abs(line.amountCents) : line.amountCents,
					currency
				)
			})),
		totalLabel: `Total ${currency}`,
		total: formatCheckoutCents(totalCents, currency)
	};
}
