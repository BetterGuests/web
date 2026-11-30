import { readArray, readBoolean, readField, readNumber, readString } from '#lib/api/json.ts';
import type { MonthEarned } from './earnings.ts';

export interface MonthSent {
	readonly month: string;
	readonly sentCents: number;
}

export interface BankPayout {
	readonly id: string;
	readonly amountCents: number;
	readonly arrivesOn: string;
	readonly status: string;
}

export interface PendingStay {
	readonly bookingId: string;
	readonly listingTitle: string;
	readonly endsOn: string;
	readonly reviewEndsOn: string;
	readonly payoutCents: number;
	readonly state: string;
}

export interface PayoutSchedule {
	readonly interval: string;
	readonly weeklyDays: readonly string[];
	readonly monthlyDays: readonly number[];
}

export interface Bank {
	readonly name: string;
	readonly last4: string;
}

export interface PayoutActivity {
	readonly hasAccount: boolean;
	readonly currency: string;
	readonly availableCents: number;
	readonly clearingCents: number;
	readonly onTheWayCents: number;
	readonly sentCents: number;
	readonly staysCents: number;
	readonly stays: readonly PendingStay[];
	readonly months: readonly MonthSent[];
	readonly earnings: readonly MonthEarned[];
	readonly recent: readonly BankPayout[];
	readonly schedule: PayoutSchedule;
	readonly bank: Bank | null;
}

function readBank(raw: unknown): Bank | null {
	const bank = readField(raw, 'bank');
	const last4 = readString(bank, 'last4');
	return last4 ? { name: readString(bank, 'name'), last4 } : null;
}

export function readPayoutActivity(raw: unknown): PayoutActivity {
	const schedule = readField(raw, 'schedule');
	return {
		hasAccount: readBoolean(raw, 'has_account'),
		currency: readString(raw, 'currency', 'usd'),
		availableCents: readNumber(raw, 'available_cents'),
		clearingCents: readNumber(raw, 'clearing_cents'),
		onTheWayCents: readNumber(raw, 'on_the_way_cents'),
		sentCents: readNumber(raw, 'sent_cents'),
		staysCents: readNumber(raw, 'stays_cents'),
		stays: readArray(raw, 'stays').map((stay) => ({
			bookingId: readString(stay, 'booking_id'),
			listingTitle: readString(stay, 'listing_title'),
			endsOn: readString(stay, 'ends_on'),
			reviewEndsOn: readString(stay, 'review_ends_on'),
			payoutCents: readNumber(stay, 'payout_cents'),
			state: readString(stay, 'state')
		})),
		months: readArray(raw, 'months').map((month) => ({
			month: readString(month, 'month'),
			sentCents: readNumber(month, 'sent_cents')
		})),
		earnings: readArray(raw, 'earnings').map((month) => ({
			month: readString(month, 'month'),
			revenueCents: readNumber(month, 'revenue_cents'),
			feeCents: readNumber(month, 'fee_cents'),
			cashbackCents: readNumber(month, 'cashback_cents'),
			earnedCents: readNumber(month, 'earned_cents')
		})),
		recent: readArray(raw, 'recent').map((payout) => ({
			id: readString(payout, 'id'),
			amountCents: readNumber(payout, 'amount_cents'),
			arrivesOn: readString(payout, 'arrives_on'),
			status: readString(payout, 'status')
		})),
		schedule: {
			interval: readString(schedule, 'interval'),
			weeklyDays: readArray(schedule, 'weekly_days').filter((day) => typeof day === 'string'),
			monthlyDays: readArray(schedule, 'monthly_days').filter((day) => typeof day === 'number')
		},
		bank: readBank(raw)
	};
}

export function pendingCents(activity: PayoutActivity): number {
	return (
		activity.staysCents + activity.clearingCents + activity.availableCents + activity.onTheWayCents
	);
}
