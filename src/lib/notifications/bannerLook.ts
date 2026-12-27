export interface BannerLook {
	readonly icon: string;
	readonly action: string;
}

const FALLBACK: BannerLook = { icon: '/icons/desk-bell.webp', action: 'View' };

const LOOKS: Readonly<Record<string, BannerLook>> = {
	booking_requested: { icon: '/icons/guests.png', action: 'Review' },
	booking_confirmed: { icon: '/icons/key-tag.png', action: 'View' },
	booking_declined: FALLBACK,
	booking_cancelled: FALLBACK,
	booking_expired: FALLBACK,
	arrival_guide_needed: { icon: '/icons/document.webp', action: 'Add' },
	arrival_ready: { icon: '/icons/trail-sign.webp', action: 'View' },
	check_in_open: { icon: '/icons/self-checkin.webp', action: 'Check in' },
	guest_checked_in: { icon: '/icons/house.webp', action: 'View' },
	check_out_reminder: { icon: '/icons/leather-suitcase.png', action: 'View' },
	guest_checked_out: { icon: '/icons/task-strip-bed.webp', action: 'View' },
	review_invite: { icon: '/icons/oak-leaf.png', action: 'Review' },
	review_published: { icon: '/icons/oak-leaf.png', action: 'Read' },
	problem_reported: { icon: '/icons/scales.webp', action: 'View' },
	problem_resolved: { icon: '/icons/scales.webp', action: 'View' },
	report_filed: { icon: '/icons/scales.webp', action: 'View' },
	user_report_filed: { icon: '/icons/scales.webp', action: 'Review' },
	identity_review: { icon: '/icons/id-card.webp', action: 'Review' },
	identity_in_review: { icon: '/icons/id-card.webp', action: 'View' },
	id_expiring: { icon: '/icons/id-card.webp', action: 'Update' },
	listing_paused: { icon: '/icons/house.webp', action: 'View' },
	listing_unpaused: { icon: '/icons/house.webp', action: 'View' },
	site_booking_question: { icon: '/icons/guests.png', action: 'Answer' },
	site_booking_disputed: { icon: '/icons/scales.webp', action: 'Review' },
	site_booking_cleaning_unknown: { icon: '/icons/scales.webp', action: 'Add it' },
	message: { icon: '/icons/chat-bubble.webp', action: 'Reply' }
};

export function bannerLook(kind: string): BannerLook {
	return LOOKS[kind] ?? FALLBACK;
}
