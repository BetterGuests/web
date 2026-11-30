import type {
	IdentityReview,
	PersonaHeldCheck,
	RejectedIdentityReview,
	ReviewedID
} from '#lib/api/identityReviews.ts';
import type { UserReport } from '#lib/api/userReports.ts';
import type { TeamStayReport } from '#lib/trips/types.ts';

export const DEMO_PARAM = 'demo';

export function isDemo(url: { readonly searchParams: { has(name: string): boolean } }): boolean {
	return url.searchParams.has(DEMO_PARAM);
}

export const DEMO_IDENTITY_REVIEWS: IdentityReview[] = [
	{
		verificationId: 'demo-id-1',
		inquiryId: 'inq_demo_name_change',
		reasons: ['name_changed'],
		completedAt: '2026-11-24T15:12:00Z',
		newName: 'Maria Elena Torres',
		previousName: 'Maria Elena Lopez'
	},
	{
		verificationId: 'demo-id-2',
		inquiryId: 'inq_demo_duplicate',
		reasons: ['duplicate_identity', 'previously_declined'],
		completedAt: '2026-11-25T09:40:00Z',
		newName: 'Daniel Okafor',
		previousName: ''
	},
	{
		verificationId: 'demo-id-3',
		inquiryId: 'inq_demo_declined',
		reasons: ['previously_declined'],
		completedAt: '2026-11-25T18:05:00Z',
		newName: 'Tyler James Reed',
		previousName: ''
	},
	{
		verificationId: 'demo-id-4',
		inquiryId: 'inq_demo_unconfirmed',
		reasons: ['name_unconfirmed', 'duplicate_identity'],
		completedAt: '2026-11-26T08:22:00Z',
		newName: '',
		previousName: 'Priya Natarajan'
	}
];

export const DEMO_PERSONA_HELD: PersonaHeldCheck[] = [
	{
		verificationId: 'demo-persona-1',
		accountId: '7f3c9a10-2b41-4c8e-9d55-1a0e6b2f4c90',
		inquiryId: 'inq_demo_persona_held',
		markedAt: '2026-11-26T14:05:00Z'
	}
];

export const DEMO_REJECTED_REVIEWS: RejectedIdentityReview[] = [
	{
		verificationId: 'demo-rejected-1',
		inquiryId: 'inq_demo_rejected_young',
		reasons: ['under_age'],
		completedAt: '2026-11-23T20:14:00Z',
		newName: 'Jordan Ellis',
		previousName: '',
		rejectedAt: '2026-11-23T20:14:00Z',
		automatic: true,
		erased: false
	},
	{
		verificationId: 'demo-rejected-2',
		inquiryId: 'inq_demo_rejected_copy',
		reasons: ['duplicate_identity'],
		completedAt: '2026-11-22T13:02:00Z',
		newName: 'Samuel Ortiz',
		previousName: '',
		rejectedAt: '2026-11-22T16:40:00Z',
		automatic: false,
		erased: false
	},
	{
		verificationId: 'demo-rejected-3',
		inquiryId: 'inq_demo_rejected_erased',
		reasons: ['previously_declined'],
		completedAt: '2026-11-18T09:30:00Z',
		newName: '',
		previousName: '',
		rejectedAt: '2026-11-18T11:00:00Z',
		automatic: false,
		erased: true
	}
];

const DEMO_FRONT = '/admin-demo/id-front.svg';
const DEMO_BACK = '/admin-demo/id-back.svg';
const DEMO_SELFIE = '/admin-demo/selfie.svg';

function demoID(
	role: ReviewedID['role'],
	name: string,
	birthDate: string,
	idClass: string,
	countryCode: string,
	expiresOn: string
): ReviewedID {
	return {
		role,
		available: true,
		name,
		birthDate,
		idClass,
		countryCode,
		expiresOn,
		frontPhotoUrl: DEMO_FRONT,
		backPhotoUrl: idClass === 'pp' ? '' : DEMO_BACK,
		selfiePhotoUrl: DEMO_SELFIE
	};
}

const DEMO_PREVIEWS: Record<string, ReviewedID[]> = {
	'demo-id-1': [
		demoID('this', 'MARIA ELENA TORRES', '1991-04-02', 'dl', 'US', '2031-04-02'),
		demoID('previous', 'MARIA ELENA LOPEZ', '1991-04-02', 'dl', 'US', '2027-04-02')
	],
	'demo-id-2': [
		demoID('this', 'DANIEL OKAFOR', '1988-09-17', 'pp', 'NG', '2033-01-10'),
		demoID('other_account', 'DANIEL OKAFOR', '1988-09-17', 'dl', 'US', '2029-09-17')
	],
	'demo-rejected-1': [demoID('this', 'JORDAN ELLIS', '2009-03-14', 'dl', 'US', '2029-03-14')],
	'demo-rejected-2': [
		demoID('this', 'SAMUEL ORTIZ', '1985-11-02', 'dl', 'US', '2030-11-02'),
		demoID('other_account', 'SAMUEL ORTIZ', '1985-11-02', 'pp', 'MX', '2031-07-19')
	],
	'demo-id-3': [demoID('this', 'TYLER JAMES REED', '2001-12-03', 'dl', 'CA', '2028-12-03')],
	'demo-id-4': [
		demoID('this', '', '1994-06-21', 'id', 'IN', '2032-06-21'),
		{
			role: 'previous',
			available: false,
			name: '',
			birthDate: '',
			idClass: '',
			countryCode: '',
			expiresOn: '',
			frontPhotoUrl: '',
			backPhotoUrl: '',
			selfiePhotoUrl: ''
		},
		demoID('other_account', 'PRIYA NATARAJAN', '1994-06-21', 'pp', 'IN', '2030-02-14')
	]
};

export function demoPreview(verificationId: string): ReviewedID[] {
	return DEMO_PREVIEWS[verificationId] ?? [];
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
