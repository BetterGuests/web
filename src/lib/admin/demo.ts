import type { UserReport } from '#lib/api/userReports.ts';
import type { TeamStayReport } from '#lib/trips/types.ts';

export const DEMO_PARAM = 'demo';

export function isDemo(url: { readonly searchParams: { has(name: string): boolean } }): boolean {
	return url.searchParams.has(DEMO_PARAM);
}

export const DEMO_STAY_REPORTS: TeamStayReport[] = [
	{
		bookingId: 'demo-booking-1',
		guestName: 'Dana Whitfield',
		hostName: 'Marcus Bell',
		cleaningFeeCents: 0,
		canDecide: true,
		listingTitle: 'Sunny loft near the river',
		details:
			'We got here at 4pm and the lockbox code did not work.\nThe host did not answer for two hours, so we paid for a hotel that night.',
		amountCents: 48600,
		resolved: false,
		refundFailed: false,
		refundCents: 0,
		note: '',
		createdAt: '2026-11-24T22:10:00Z'
	},
	{
		bookingId: 'demo-booking-2',
		guestName: 'Priya Natarajan',
		hostName: 'Lena Ortiz',
		cleaningFeeCents: 0,
		canDecide: true,
		listingTitle: 'Quiet cabin with a hot tub',
		details:
			'The hot tub was drained and covered. The listing photos show it full, and it was the reason we booked.',
		amountCents: 91250,
		resolved: false,
		refundFailed: false,
		refundCents: 0,
		note: '',
		createdAt: '2026-11-25T17:45:00Z'
	},
	{
		bookingId: 'demo-booking-3',
		guestName: 'Chris Park',
		hostName: 'Sam Reyes',
		cleaningFeeCents: 0,
		canDecide: true,
		listingTitle: 'Downtown studio, walk to everything',
		details:
			'Sheets had hair on them and the bathroom was not cleaned. Photos sent to the host in messages.',
		amountCents: 21900,
		resolved: false,
		refundFailed: false,
		refundCents: 0,
		note: '',
		createdAt: '2026-11-26T07:30:00Z'
	}
];

export const DEMO_USER_REPORTS: UserReport[] = [
	{
		id: 'demo-report-1',
		target: 'listing',
		reason: 'inaccurate',
		details: 'The photos show a private pool. The address is an apartment block with no pool.',
		status: 'open',
		reporterName: 'Dana Whitfield',
		subjectId: 'demo-marcus',
		subjectName: 'Marcus Bell',
		subjectReports: 2,
		listingTitle: 'Sunny loft near the river',
		fromConversation: false,
		createdAt: '2026-11-25T15:20:00Z'
	},
	{
		id: 'demo-report-2',
		target: 'host',
		reason: 'off_platform_payment',
		details: 'The host asked me to send a deposit by bank transfer before check-in.',
		status: 'open',
		reporterName: 'Priya Natarajan',
		subjectId: 'demo-marcus',
		subjectName: 'Marcus Bell',
		subjectReports: 2,
		listingTitle: 'Sunny loft near the river',
		fromConversation: true,
		createdAt: '2026-11-26T09:05:00Z'
	},
	{
		id: 'demo-report-3',
		target: 'guest',
		reason: 'property_damage',
		details: 'A window was broken and the guest left without saying anything.',
		status: 'open',
		reporterName: 'Lena Ortiz',
		subjectId: 'demo-chris',
		subjectName: 'Chris Park',
		subjectReports: 1,
		listingTitle: 'Quiet cabin with a hot tub',
		bookingId: 'demo-booking-2',
		fromConversation: false,
		createdAt: '2026-11-26T18:40:00Z'
	}
];
