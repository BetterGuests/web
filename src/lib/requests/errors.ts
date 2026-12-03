import { ApiError } from '#lib/api/api.ts';
import type { ErrorMessage } from './types.ts';

const FALLBACK = 'Something went wrong. Try again.';

export function describeApiError(error: unknown): ErrorMessage {
	if (!(error instanceof ApiError)) {
		return { title: 'That did not work.', body: FALLBACK, canRetry: true };
	}
	switch (error.status) {
		case 0:
			return {
				title: 'No connection.',
				body: 'Check your connection and try again.',
				canRetry: true
			};
		case 400:
			return {
				title: 'Check your dates.',
				body: error.message.includes('YYYY')
					? 'Pick your dates again.'
					: `${capitalize(error.message)}.`,
				canRetry: false
			};
		case 401:
			return {
				title: 'Sign in to book.',
				body: 'Sign in, then try again.',
				canRetry: false
			};
		case 403:
			if (error.code === 'steps_required') {
				return {
					title: 'Finish your account to book.',
					body: 'Verify your mobile number and accept the guest agreement.',
					canRetry: false,
					needsBasics: true
				};
			}
			if (error.code === 'booking_refused') {
				return {
					title: 'We can’t take this booking.',
					body: 'Contact support if this is a mistake.',
					canRetry: false
				};
			}
			return {
				title: 'Verify your ID to book.',
				body: 'A current ID check is required.',
				canRetry: false,
				needsIdCheck: error.code === 'verification_required'
			};
		case 404:
			return {
				title: 'We cannot find this booking.',
				body: 'Start again from the stay.',
				canRetry: false
			};
		case 409:
			return {
				title: 'Those dates are taken.',
				body: 'Pick other dates, or check your trips.',
				canRetry: false
			};
		case 422:
			return {
				title: 'This stay has no price yet.',
				body: 'Try another stay.',
				canRetry: false
			};
		default:
			return { title: 'That did not work.', body: FALLBACK, canRetry: true };
	}
}

function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1).replace(/\.$/, '');
}

export function formatCents(cents: number, currency: string): string {
	const whole = cents % 100 === 0;
	return (cents / 100).toLocaleString('en-US', {
		style: 'currency',
		currency: currency.toUpperCase(),
		minimumFractionDigits: whole ? 0 : 2,
		maximumFractionDigits: 2
	});
}
