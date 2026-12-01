import type { CashbackTrip } from '#lib/cashback/types.ts';
import type { BookingReviews, ReviewInput, TripStay } from '#lib/trips/types.ts';

export interface ErrorMessage {
	readonly title: string;
	readonly body: string;
	readonly canRetry: boolean;
	readonly needsIdCheck?: boolean;
	// The server's progressive rule wants a verified phone or the guest
	// agreement first (code steps_required).
	readonly needsBasics?: boolean;
}

export interface CardError {
	readonly code?: string;
	readonly decline_code?: string;
	readonly message?: string;
	readonly type?: string;
}

export interface CheckoutActions {
	readonly sendPhoto: (taskKey: string, file: File) => Promise<void>;
	readonly reloadCashback: () => Promise<CashbackTrip | null>;
	readonly checkOut: () => Promise<TripStay>;
	readonly loadReviews: () => Promise<BookingReviews>;
	readonly sendReview: (input: ReviewInput) => Promise<void>;
}
