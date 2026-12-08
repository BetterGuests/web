export type Conversion =
	| 'signup_started'
	| 'signup_form_shown'
	| 'waitlist_joined'
	| 'booking_requested'
	| 'listing_published';

const COUNTED_PREFIX = 'bg.counted.';

export function trackConversion(conversion: Conversion): void {
	try {
		window.visitors?.track(conversion);
	} catch {
		// One analytics provider failing must not stop the other.
	}
	try {
		window.posthog?.capture(conversion);
	} catch {
		return;
	}
}

export function trackConversionOnce(conversion: Conversion): void {
	try {
		const key = `${COUNTED_PREFIX}${conversion}`;
		if ((!window.visitors && !window.posthog) || localStorage.getItem(key)) return;
		localStorage.setItem(key, '1');
	} catch {
		return;
	}
	trackConversion(conversion);
}
