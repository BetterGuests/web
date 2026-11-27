import type { BookingDetail } from '#lib/api/bookings.ts';
import type { CategoryKey, StayPhase, TripNotification, TripRole } from '#lib/trips/types.ts';

export const REVIEW_CATEGORIES: readonly { key: CategoryKey; label: string }[] = [
	{ key: 'value', label: 'Value' },
	{ key: 'cleanliness', label: 'Cleanliness' },
	{ key: 'accuracy', label: 'As listed' },
	{ key: 'check_in', label: 'Check-in' },
	{ key: 'communication', label: 'Communication' },
	{ key: 'location', label: 'Location' }
];

export const US_TIME_ZONES: readonly { value: string; label: string }[] = [
	{ value: 'America/New_York', label: 'Eastern' },
	{ value: 'America/Chicago', label: 'Central' },
	{ value: 'America/Denver', label: 'Mountain' },
	{ value: 'America/Phoenix', label: 'Arizona' },
	{ value: 'America/Los_Angeles', label: 'Pacific' },
	{ value: 'America/Anchorage', label: 'Alaska' },
	{ value: 'Pacific/Honolulu', label: 'Hawaii' }
];

type Trip = Pick<BookingDetail, 'status' | 'startsOn' | 'endsOn' | 'role'>;

const OPEN_STATUSES: readonly BookingDetail['status'][] = ['requested', 'pending', 'confirmed'];

export function isOpenTrip(trip: Pick<BookingDetail, 'status' | 'endsOn'>, today: string): boolean {
	return OPEN_STATUSES.includes(trip.status) && trip.endsOn >= today;
}

export interface TripGroups<T> {
	readonly now: T[];
	readonly upcoming: T[];
	readonly past: T[];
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
			.filter((booking) => !open.includes(booking))
			.sort((first, second) => second.endsOn.localeCompare(first.endsOn))
	};
}

export function notificationPath(
	notification: Pick<TripNotification, 'kind' | 'bookingId'> &
		Partial<Pick<TripNotification, 'role'>>
): string {
	if (notification.kind === 'report_filed') return '/admin/stay-reports';
	if (notification.kind === 'user_report_filed') return '/admin/user-reports';
	if (notification.kind === 'identity_review') return '/admin/identity-reviews';
	if (notification.kind === 'id_expiring' || notification.kind === 'identity_in_review') {
		return '/verify';
	}
	if (notification.kind === 'listing_paused' || notification.kind === 'listing_unpaused') {
		return notification.role === 'team' ? '/admin/listings' : '/hosting';
	}
	if (notification.kind === 'booking_requested') return '/hosting/requests';
	if (notification.kind.startsWith('payout_')) return '/hosting/payouts';
	if (notification.kind === 'photo_retake') return `/trips/${notification.bookingId}/tasks`;
	if (notification.kind === 'photos_waiting') return '/hosting/reviews-waiting';
	if (notification.kind === 'review_invite' || notification.kind === 'review_published') {
		return `/reviews/${notification.bookingId}`;
	}
	return `/trips/${notification.bookingId}`;
}

export function phaseHeadline(phase: StayPhase, role: TripRole): string {
	const guest = role === 'guest';
	switch (phase) {
		case 'awaiting_confirmation':
			return 'Not confirmed yet';
		case 'upcoming':
			return 'Coming up';
		case 'arrival_ready':
			return guest ? 'Almost time' : 'Your guest arrives soon';
		case 'check_in_open':
			return guest ? 'Check-in is open' : 'Waiting for check-in';
		case 'checked_in':
			return guest ? 'You are checked in' : 'Your guest is staying';
		case 'checked_out':
			return guest ? 'You are checked out' : 'Your guest has left';
		case 'completed':
			return 'Stay finished';
		case 'cancelled':
			return 'This booking is off';
	}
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

const TRIP_PAGE_STATUSES: readonly BookingDetail['status'][] = [
	'confirmed',
	'completed',
	'cancelled'
];

export function tripAction(trip: Pick<BookingDetail, 'id' | 'status'>): {
	readonly label: string;
	readonly path: string;
} {
	const labels: Partial<Record<BookingDetail['status'], string>> = {
		requested: 'View request',
		pending: 'Finish payment'
	};
	return { label: labels[trip.status] ?? 'Manage trip', path: tripDestination(trip) };
}

export function tripDestination(trip: Pick<BookingDetail, 'id' | 'status'>): string {
	return TRIP_PAGE_STATUSES.includes(trip.status) ? `/trips/${trip.id}` : `/book/${trip.id}`;
}

export function tripCardPath(
	trip: Pick<BookingDetail, 'id' | 'listingId' | 'status' | 'endsOn'>,
	today: string
): string {
	return isOpenTrip(trip, today)
		? `/stays/${trip.listingId}?trip=${trip.id}`
		: tripDestination(trip);
}
