export type TripRole = 'guest' | 'host';

export type NotificationRole = TripRole | 'team';

export type StayPhase =
	| 'awaiting_confirmation'
	| 'upcoming'
	| 'arrival_ready'
	| 'check_in_open'
	| 'checked_in'
	| 'checked_out'
	| 'completed'
	| 'cancelled';

export interface ArrivalDetails {
	readonly entryInstructions: string;
	readonly entryCode: string;
	readonly wifiName: string;
	readonly wifiPassword: string;
	readonly checkoutInstructions: string;
}

export interface StayAddress {
	readonly line1: string;
	readonly line2: string;
	readonly city: string;
	readonly region: string;
	readonly postalCode: string;
	readonly countryCode: string;
}

export interface TripStay {
	readonly bookingId: string;
	readonly listingId: string;
	readonly listingTitle: string;
	readonly role: TripRole;
	readonly phase: StayPhase;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly checkInAt: string;
	readonly checkOutAt: string;
	readonly arrivalOpensAt: string;
	readonly checkOutOpensAt: string;
	readonly timeZone: string;
	readonly checkedInAt?: string;
	readonly checkedOutAt?: string;
	readonly canCheckIn: boolean;
	readonly canCheckOut: boolean;
	readonly arrival?: ArrivalDetails;
	readonly address?: StayAddress;
}

export interface ArrivalGuideInput extends ArrivalDetails {
	checkInTime: string;
	checkOutTime: string;
	timeZone: string;
}

export interface ArrivalGuide extends ArrivalGuideInput {
	readonly listingTitle: string;
	readonly saved: boolean;
}

export interface Review {
	readonly id: string;
	readonly listingTitle: string;
	readonly authorRole: TripRole;
	readonly authorName: string;
	readonly rating: number;
	readonly comment: string;
	readonly createdAt: string;
}

export type CategoryKey =
	'cleanliness' | 'accuracy' | 'check_in' | 'communication' | 'location' | 'value';

export type CategoryScores = Partial<Record<CategoryKey, number>>;

export interface ReviewInput {
	readonly rating: number;
	readonly comment: string;
	readonly categories?: CategoryScores;
}

export interface ReviewList {
	readonly count: number;
	readonly average: number;
	readonly reviews: Review[];
}

export interface ReviewSummary {
	readonly summary: string;
	readonly reviewCount: number;
	readonly updatedAt?: string;
}

export interface ListingReviews extends ReviewList {
	readonly categories: CategoryScores;
}

export interface BookingReviews {
	readonly listingTitle: string;
	readonly role: TripRole;
	readonly subjectName: string;
	readonly canReview: boolean;
	readonly windowClosesAt?: string;
	readonly mine?: Review;
	readonly theirs?: Review;
}

export interface PendingReview {
	readonly bookingId: string;
	readonly listingTitle: string;
	readonly role: TripRole;
	readonly subjectName: string;
	readonly windowClosesAt: string;
}

export interface TripNotification {
	readonly id: string;
	readonly bookingId: string;
	readonly role: NotificationRole;
	readonly kind: string;
	readonly title: string;
	readonly body: string;
	readonly createdAt: string;
	readonly read: boolean;
}

export interface StayReport {
	readonly bookingId: string;
	readonly listingTitle: string;
	readonly details: string;
	readonly amountCents: number;
	readonly resolved: boolean;
	readonly refundFailed: boolean;
	readonly refundCents: number;
	readonly note: string;
	readonly createdAt: string;
}

export interface TeamStayReport extends StayReport {
	readonly guestName: string;
	readonly hostName: string;
	readonly cleaningFeeCents: number;
	readonly canDecide: boolean;
	readonly resolvedAt?: string;
}

export type CancelledBy = 'guest' | 'host' | 'expired' | 'team';

export interface CancellationOptions {
	readonly role: TripRole;
	readonly canCancel: boolean;
	readonly amountCents: number;
	readonly cleaningFeeCents?: number;
	readonly refundCents: number;
	readonly currency: string;
	readonly freeUntil?: string;
	readonly canReport: boolean;
	readonly reportClosesAt?: string;
	readonly cancellation?: {
		readonly cancelledBy: CancelledBy;
		readonly refundCents: number;
		readonly refunded: boolean;
		readonly refundFailed: boolean;
		readonly refundReturned: boolean;
	};
	readonly report?: StayReport;
}

export interface PopularListing {
	readonly listingId: string;
	readonly title: string;
	readonly hostName: string;
	readonly city: string;
	readonly bookings: number;
	readonly reviews: number;
	readonly rating: number;
	readonly coverPhotoUrl: string;
}

export interface AdminListing {
	readonly listingId: string;
	readonly hostId: string;
	readonly title: string;
	readonly hostName: string;
	readonly city: string;
	readonly paused: boolean;
	readonly takenDown: boolean;
	readonly reason: string;
	readonly hostCancellations: number;
	readonly coverPhotoUrl: string;
}
