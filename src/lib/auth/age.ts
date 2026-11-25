import type { AgeGate, AgeResult, DateParts } from '#lib/auth/types.ts';

export const AGE_STORAGE_KEY = 'bg:age-gate';
const MIN_YEAR = 1900;

function completedYears(birth: Date, today: Date): number {
	const years = today.getFullYear() - birth.getFullYear();
	const monthDelta = today.getMonth() - birth.getMonth();
	const beforeBirthday = monthDelta < 0 || (monthDelta === 0 && today.getDate() < birth.getDate());
	return beforeBirthday ? years - 1 : years;
}

export function ageFromParts({ month, day, year }: DateParts, today: Date = new Date()): AgeResult {
	const m = Number(month);
	const d = Number(day);
	const y = Number(year);
	const valid = Number.isInteger(m) && Number.isInteger(d) && Number.isInteger(y) && y >= MIN_YEAR;
	if (!valid) return { ok: false, reason: 'invalid' };
	const birth = new Date(y, m - 1, d);
	const sameDate = birth.getFullYear() === y && birth.getMonth() === m - 1 && birth.getDate() === d;
	if (!sameDate || birth > today) return { ok: false, reason: 'invalid' };
	return { ok: true, age: completedYears(birth, today) };
}

export function readAgeGate(): AgeGate | null {
	try {
		const value = localStorage.getItem(AGE_STORAGE_KEY);
		return value === 'adult' || value === 'minor' ? value : null;
	} catch {
		return null;
	}
}

export function saveAgeGate(value: AgeGate): void {
	try {
		localStorage.setItem(AGE_STORAGE_KEY, value);
	} catch {
		return;
	}
}

const MONTH_FIRST_DIGIT_THAT_ENDS_ENTRY = 1;
const DAY_FIRST_DIGIT_THAT_ENDS_ENTRY = 3;

export function digitsOnly(value: string): string {
	return value.replace(/\D/g, '');
}

export function isMonthEntryComplete(value: string): boolean {
	return (
		value.length >= 2 || (value.length === 1 && Number(value) > MONTH_FIRST_DIGIT_THAT_ENDS_ENTRY)
	);
}

export function isDayEntryComplete(value: string): boolean {
	return (
		value.length >= 2 || (value.length === 1 && Number(value) > DAY_FIRST_DIGIT_THAT_ENDS_ENTRY)
	);
}
