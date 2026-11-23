import { api, ApiError } from '#lib/api/api.ts';
import type { DateParts } from '#lib/auth/types.ts';

export const MINIMUM_AGE = 18;

const PENDING_DOB_KEY = 'bg:pending-dob';
const AGE_REQUIRED_CODE = 'age_confirmation_required';
const UNDERAGE_CODE = 'underage';
const HTTP_CLIENT_ERROR_MIN = 400;
const HTTP_CLIENT_ERROR_MAX = 500;

export function toIsoDate({ month, day, year }: DateParts): string {
	return `${year.padStart(4, '0')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

export function rememberPendingDob(isoDate: string): void {
	try {
		sessionStorage.setItem(PENDING_DOB_KEY, isoDate);
	} catch {
		return;
	}
}

function readPendingDob(): string | null {
	try {
		return sessionStorage.getItem(PENDING_DOB_KEY);
	} catch {
		return null;
	}
}

function clearPendingDob(): void {
	try {
		sessionStorage.removeItem(PENDING_DOB_KEY);
	} catch {
		return;
	}
}

export function confirmAge(isoDate: string): Promise<unknown> {
	return api('/api/v1/compliance/age', { method: 'POST', body: { date_of_birth: isoDate } });
}

export async function submitPendingAge(): Promise<void> {
	const isoDate = readPendingDob();
	if (!isoDate) return;
	try {
		await confirmAge(isoDate);
		clearPendingDob();
	} catch (error) {
		if (
			error instanceof ApiError &&
			error.status >= HTTP_CLIENT_ERROR_MIN &&
			error.status < HTTP_CLIENT_ERROR_MAX
		) {
			clearPendingDob();
		}
	}
}

export function isUnderage(error: unknown): boolean {
	return error instanceof ApiError && error.code === UNDERAGE_CODE;
}

export function ageConfirmationPath(error: unknown, next: string): string | null {
	if (!(error instanceof ApiError) || error.code !== AGE_REQUIRED_CODE) return null;
	return `/confirm-age?next=${encodeURIComponent(next)}`;
}
