import { nightlyCents } from '#lib/stays/listingMedia.ts';
import type { AirbnbPrice } from '#lib/stays/types.ts';

export const AIRBNB_GUEST_FEE_BPS = 1420;

export type ElsewhereChoice = 'no' | 'airbnb' | 'other';

export const ELSEWHERE_OPTIONS: { value: ElsewhereChoice; label: string }[] = [
	{ value: 'no', label: 'Only here' },
	{ value: 'airbnb', label: 'Airbnb' },
	{ value: 'other', label: 'Somewhere else' }
];

export interface ElsewhereForm {
	choice: ElsewhereChoice;
	airbnbUrl: string;
	airbnbNightly: string;
	airbnbCleaning: string;
	airbnbChargesGuests: boolean;
	calendarUrl: string;
}

export interface ElsewhereProblems {
	airbnbUrl?: string;
	airbnbNightly?: string;
	airbnbCleaning?: string;
	calendarUrl?: string;
}

const ROOM_PATTERN =
	/^(?:https?:\/\/)?(?:www\.|m\.)?airbnb\.[a-z]{2,3}(?:\.[a-z]{2})?\/rooms\/(?:plus\/)?(\d{1,30})\/?(?:[?#].*)?$/i;
const CALENDAR_PATTERN = /^(?:https|webcal):\/\/\S+$/i;

export function airbnbRoomUrl(input: string): string | null {
	const match = ROOM_PATTERN.exec(input.trim());
	return match ? `https://www.airbnb.com/rooms/${match[1]}` : null;
}

function cleaningCents(input: string): number | null {
	const text = input.trim();
	if (text === '' || /^\$?0+(\.0+)?$/.test(text)) return 0;
	return nightlyCents(text);
}

export function emptyElsewhere(ourNightlyCents: number): ElsewhereForm {
	return {
		choice: 'no',
		airbnbUrl: '',
		airbnbNightly: ourNightlyCents > 0 ? String(ourNightlyCents / 100) : '',
		airbnbCleaning: '',
		airbnbChargesGuests: true,
		calendarUrl: ''
	};
}

export function elsewhereFrom(saved: AirbnbPrice, ourNightlyCents: number): ElsewhereForm {
	return {
		...emptyElsewhere(ourNightlyCents),
		choice: 'airbnb',
		airbnbUrl: saved.url,
		airbnbNightly: String(saved.nightlyCents / 100),
		airbnbCleaning: saved.cleaningCents > 0 ? String(saved.cleaningCents / 100) : '',
		airbnbChargesGuests: saved.guestFeeBps > 0
	};
}

export type ElsewhereCheck =
	| { ok: true; airbnb: AirbnbPrice | null; calendarUrl: string }
	| { ok: false; problems: ElsewhereProblems };

export function checkElsewhere(form: ElsewhereForm): ElsewhereCheck {
	if (form.choice === 'no') return { ok: true, airbnb: null, calendarUrl: '' };
	const problems: ElsewhereProblems = {};
	const calendarUrl = form.calendarUrl.trim();
	if (calendarUrl !== '' && !CALENDAR_PATTERN.test(calendarUrl)) {
		problems.calendarUrl = 'Paste a calendar link that starts with https or webcal.';
	}
	if (form.choice === 'other') {
		return Object.keys(problems).length
			? { ok: false, problems }
			: { ok: true, airbnb: null, calendarUrl };
	}
	const url = airbnbRoomUrl(form.airbnbUrl);
	if (!url)
		problems.airbnbUrl = 'Paste your Airbnb listing link. It looks like airbnb.com/rooms/12345.';
	const nightly = nightlyCents(form.airbnbNightly);
	if (nightly === null) problems.airbnbNightly = 'Enter your Airbnb nightly price.';
	const cleaning = cleaningCents(form.airbnbCleaning);
	if (cleaning === null) problems.airbnbCleaning = 'Enter a cleaning fee, or leave it empty.';
	if (!url || nightly === null || cleaning === null || Object.keys(problems).length) {
		return { ok: false, problems };
	}
	return {
		ok: true,
		calendarUrl,
		airbnb: {
			url,
			nightlyCents: nightly,
			cleaningCents: cleaning,
			guestFeeBps: form.airbnbChargesGuests ? AIRBNB_GUEST_FEE_BPS : 0
		}
	};
}
