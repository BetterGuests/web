export const MAX_MINIMUM_NIGHTS = 90;
export const MINIMUM_NIGHTS_PROBLEM = `Enter a minimum stay from 1 to ${MAX_MINIMUM_NIGHTS} nights.`;

const WHOLE_NUMBER = /^\d+$/;

export function minimumNights(input: string): number | null {
	const text = input.trim();
	if (text === '') return 1;
	if (!WHOLE_NUMBER.test(text)) return null;
	const nights = Number(text);
	return nights >= 1 && nights <= MAX_MINIMUM_NIGHTS ? nights : null;
}
