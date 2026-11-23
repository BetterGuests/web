export const AGE_STORAGE_KEY = 'bg:age-gate';
const MS_PER_YEAR = 365.2425 * 24 * 60 * 60 * 1000;
const MIN_YEAR = 1900;

/**
 * @param {{ month: string, day: string, year: string }} parts
 * @param {Date} [today]
 * @returns {{ ok: true, age: number } | { ok: false, reason: 'invalid' }}
 */
export function ageFromParts({ month, day, year }, today = new Date()) {
	const m = Number(month);
	const d = Number(day);
	const y = Number(year);
	const valid =
		Number.isInteger(m) && Number.isInteger(d) && Number.isInteger(y) && y >= MIN_YEAR;
	if (!valid) return { ok: false, reason: 'invalid' };
	const birth = new Date(y, m - 1, d);
	const sameDate =
		birth.getFullYear() === y && birth.getMonth() === m - 1 && birth.getDate() === d;
	if (!sameDate || birth > today) return { ok: false, reason: 'invalid' };
	return { ok: true, age: Math.floor((today.getTime() - birth.getTime()) / MS_PER_YEAR) };
}

/** @returns {'adult' | 'minor' | null} */
export function readAgeGate() {
	try {
		const value = localStorage.getItem(AGE_STORAGE_KEY);
		return value === 'adult' || value === 'minor' ? value : null;
	} catch {
		return null;
	}
}

/** @param {'adult' | 'minor'} value */
export function saveAgeGate(value) {
	try {
		localStorage.setItem(AGE_STORAGE_KEY, value);
	} catch {
		return;
	}
}
