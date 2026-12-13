export type Conversion =
	| 'signup_started'
	| 'signup_form_shown'
	| 'waitlist_joined'
	| 'booking_requested'
	| 'listing_published';

const COUNTED_PREFIX = 'bg.counted.';

export function trackConversion(conversion: Conversion): void {
	try {
		window.dataLayer?.push({ event: conversion });
	} catch {}
	try {
		window.posthog?.capture(conversion);
	} catch {
		return;
	}
}

export function trackConversionOnce(conversion: Conversion): void {
	try {
		const key = `${COUNTED_PREFIX}${conversion}`;
		if ((!window.dataLayer && !window.posthog) || localStorage.getItem(key)) return;
		localStorage.setItem(key, '1');
	} catch {
		return;
	}
	trackConversion(conversion);
}
