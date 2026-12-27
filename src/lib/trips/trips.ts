import type { BookingDetail } from '#lib/api/bookings.ts';
import type { CategoryKey, TripNotification } from '#lib/trips/types.ts';

export const REVIEW_CATEGORIES: readonly { key: CategoryKey; label: string }[] = [
	{ key: 'value', label: 'Value' },
	{ key: 'cleanliness', label: 'Cleanliness' },
	{ key: 'accuracy', label: 'As listed' },
	{ key: 'check_in', label: 'Check-in' },
	{ key: 'communication', label: 'Communication' },
	{ key: 'location', label: 'Location' }
];

type Trip = Pick<BookingDetail, 'status' | 'startsOn' | 'endsOn' | 'role'>;

const OPEN_STATUSES: readonly BookingDetail['status'][] = [
	'awaiting_payment',
	'requested',
	'confirmed'
];

export function isOpenTrip(trip: Pick<BookingDetail, 'status' | 'endsOn'>, today: string): boolean {
	return OPEN_STATUSES.includes(trip.status) && trip.endsOn >= today;
}

export interface TripGroups<T> {
	readonly now: T[];
	readonly upcoming: T[];
	readonly past: T[];
	readonly cancelled: T[];
}

export function groupTrips<T extends Trip>(bookings: readonly T[], today: string): TripGroups<T> {
	const mine = bookings.filter((booking) => booking.role === 'guest');
	const open = mine.filter((booking) => isOpenTrip(booking, today));
	const byArrival = (first: T, second: T) => first.startsOn.localeCompare(second.startsOn);
	const underway = (booking: T) => booking.status === 'confirmed' && booking.startsOn <= today;
	return {
		now: open.filter(underway).sort(byArrival),
		upcoming: open.filter((booking) => !underway(booking)).sort(byArrival),
		past: mine
			.filter((booking) => !open.includes(booking) && booking.status !== 'cancelled')
			.sort((first, second) => second.endsOn.localeCompare(first.endsOn)),
		cancelled: mine
			.filter((booking) => booking.status === 'cancelled')
			.sort((first, second) => second.startsOn.localeCompare(first.startsOn))
	};
}

const PAYOUT_KINDS: readonly string[] = ['payout_sent', 'payout_setup_needed', 'payout_on_hold'];

export function notificationPath(
	notification: Pick<TripNotification, 'kind' | 'bookingId'> &
		Partial<Pick<TripNotification, 'role'>>
): string {
	if (notification.kind === 'report_filed') return '/admin/stay-reports';
	if (notification.kind === 'user_report_filed') return '/admin/user-reports';
	if (notification.kind === 'identity_review') return '/admin/identity';
	if (notification.kind === 'id_expiring' || notification.kind === 'identity_in_review') {
		return '/verify';
	}
	if (notification.kind === 'listing_paused' || notification.kind === 'listing_unpaused') {
		return notification.role === 'team' ? '/admin/listings' : '/messages';
	}
	if (notification.kind === 'booking_requested') {
		return '/hosting/requests';
	}
	if (notification.kind === 'site_booking_question') return '/hosting/site-bookings';
	if (notification.kind === 'site_booking_disputed') return '/admin/site-bookings';
	if (notification.kind === 'site_booking_cleaning_unknown') return '/admin/site-bookings';
	if (PAYOUT_KINDS.includes(notification.kind)) return '/hosting/payments';
	if (notification.kind === 'review_invite' || notification.kind === 'review_published') {
		return `/reviews/${notification.bookingId}`;
	}
	return `/trips/${notification.bookingId}`;
}

export function formatMoment(iso: string, timeZone: string): string {
	const moment = new Date(iso);
	if (Number.isNaN(moment.getTime())) return '';
	return moment.toLocaleString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
		timeZone: timeZone || undefined,
		timeZoneName: 'short'
	});
}

export function formatClock(timeOfDay: string): string {
	const [hours = Number.NaN, minutes = Number.NaN] = timeOfDay.split(':').map(Number);
	if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return '';
	const suffix = hours < 12 ? 'AM' : 'PM';
	return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function reviewMonth(iso: string): string {
	const moment = new Date(iso);
	if (Number.isNaN(moment.getTime())) return '';
	return moment.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function tripCardPath(trip: Pick<BookingDetail, 'id'>): string {
	return `/trips/${trip.id}`;
}
