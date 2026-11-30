import { formatMoney } from '../cashback/bundles.ts';

export const MIN_CLEANING_FEE_CENTS = 500;
export const MAX_CLEANING_FEE_CENTS = 100_000;
export const CLEANING_FEE_PROBLEM = 'Enter a cleaning fee from $5 to $1,000, or leave it empty.';

const CENTS_PER_DOLLAR = 100;
const FEE_PATTERN = /^\d+(\.\d{1,2})?$/;

export function cleaningFeeCents(input: string): number | null {
	const text = input.trim().replace(/^\$/, '').replaceAll(',', '');
	if (text === '') return 0;
	if (!FEE_PATTERN.test(text)) return null;
	const cents = Math.round(Number(text) * CENTS_PER_DOLLAR);
	if (cents === 0) return 0;
	return cents >= MIN_CLEANING_FEE_CENTS && cents <= MAX_CLEANING_FEE_CENTS ? cents : null;
}

export function shareWords(feeCents: number, choreCount: number): string {
	if (choreCount < 1) return '';
	const smallest = Math.floor(feeCents / choreCount) / CENTS_PER_DOLLAR;
	const even = feeCents % choreCount === 0;
	return `${even ? '' : 'about '}${formatMoney(smallest)} a chore`;
}

export function moneyBackName(feeDollars: number): string {
	return feeDollars > 0 ? 'Cleaning fee back' : 'Cash back';
}
