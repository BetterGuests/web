import { ApiError } from '#lib/api/api.ts';
import type { CardError, ErrorMessage } from './types.ts';

const FALLBACK = 'Something went wrong on our side. Please try again.';

const nonEmpty = (value: string | undefined): string | undefined =>
	value?.length ? value : undefined;

export function describeApiError(error: unknown): ErrorMessage {
	if (!(error instanceof ApiError)) {
		return { title: 'That did not work.', body: FALLBACK, canRetry: true };
	}
	switch (error.status) {
		case 0:
			return {
				title: 'No connection.',
				body: 'We could not reach the server. Check your internet and try again.',
				canRetry: true
			};
		case 400:
			return {
				title: 'Check your dates.',
				body: error.message.includes('YYYY')
					? 'Those dates do not look right. Pick them again.'
					: `${capitalize(error.message)}.`,
				canRetry: false
			};
		case 401:
			return {
				title: 'Please sign in.',
				body: 'You need to sign in before you can book.',
				canRetry: false
			};
		case 403:
			if (error.code === 'steps_required') {
				return {
					title: 'Finish your account to book.',
					body: 'Verify your mobile number and accept the guest agreement. It takes about a minute.',
					canRetry: false,
					needsBasics: true
				};
			}
			if (error.code === 'booking_refused') {
				return {
					title: 'We can’t take this booking.',
					body: 'If you think this is a mistake, contact support and we’ll look into it.',
					canRetry: false
				};
			}
			return {
				title: 'Verify your ID to book.',
				body: 'We need a current ID check before we can hold your dates.',
				canRetry: false,
				needsIdCheck: error.code === 'verification_required'
			};
		case 404:
			return {
				title: 'We cannot find this booking.',
				body: 'It may have been removed. Start again from the stay.',
				canRetry: false
			};
		case 409:
			return {
				title: 'This one is not open to pay.',
				body: 'It may already be paid, or those dates are taken. Check your trips.',
				canRetry: false
			};
		case 422:
			return {
				title: 'This stay has no price yet.',
				body: 'The host has not finished setting it up. Try another stay.',
				canRetry: false
			};
		default:
			return { title: 'That did not work.', body: FALLBACK, canRetry: true };
	}
}

function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1).replace(/\.$/, '');
}

export function describeCardError(error: CardError): string {
	const key = nonEmpty(error.decline_code) ?? error.code;
	switch (key) {
		case 'insufficient_funds':
			return 'This card does not have enough money. Try a different card.';
		case 'expired_card':
			return 'This card has expired. Try a different card.';
		case 'incorrect_cvc':
		case 'invalid_cvc':
			return 'The security code is wrong. Check the 3 or 4 digits on your card.';
		case 'incorrect_number':
		case 'invalid_number':
			return 'The card number is wrong. Check it and try again.';
		case 'authentication_required':
		case 'payment_intent_authentication_failure':
			return 'We could not check your card with your bank. Try again, or use a different card.';
		case 'card_declined':
		case 'generic_decline':
		case 'do_not_honor':
			return 'Your bank said no to this card. Try a different card, or call your bank.';
		default:
			return nonEmpty(error.message) ?? 'The payment did not go through. Please try again.';
	}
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
