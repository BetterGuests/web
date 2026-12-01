export type TaskStatus = 'todo' | 'checking' | 'approved' | 'rejected';
export type SettlementStatus = 'processing' | 'awaiting_host' | 'blocked' | 'settled';
export type CashbackRefund = 'pending' | 'succeeded' | 'failed' | 'returned';
export type ReviewDecision = 'approve' | 'reject';
export type CashbackArt = 'verify' | 'tasks' | 'review' | 'refund';

export interface CashbackTask {
	readonly key: string;
	readonly label: string;
	readonly hint: string;
	readonly instructions?: string;
	readonly exampleUrl?: string;
	readonly status: TaskStatus;
	readonly note?: string;
	readonly photoUrl?: string;
	readonly submissionId?: string;
	readonly share?: number;
}

export interface CashbackBundle {
	readonly key: string;
	readonly label: string;
	readonly amount: number;
	readonly status: TaskStatus;
	readonly tasks: readonly CashbackTask[];
}

export interface CashbackMoney {
	readonly earned: number;
	readonly expected: number;
	readonly cap: number;
	readonly cleaningFee?: number;
	readonly photosOpenAt: string;
	readonly photosCloseAt: string;
	readonly settlesAt: string;
	readonly settlement?: SettlementStatus;
	readonly cashbackRefund?: CashbackRefund;
}

export type PhotoState = 'not_eligible' | 'before_checkout' | 'open' | 'closed';
export type PhotoReason = 'verification_required' | 'not_paid' | 'no_chores';

/** The server's answer to "may this guest send cash back photos now?" */
export interface PhotoAccess {
	readonly state: PhotoState;
	readonly reason?: PhotoReason;
	readonly checkedOut: boolean;
	readonly submitted: boolean;
}

export interface CashbackTrip extends CashbackMoney {
	readonly id: string;
	readonly verified: boolean;
	readonly canEarn: boolean;
	/** Missing only from servers older than the photo-state change. */
	readonly photos?: PhotoAccess;
	readonly bundles: readonly CashbackBundle[];
}

export interface HostBooking extends CashbackMoney {
	readonly id: string;
	readonly guestId: string;
	readonly listingTitle: string;
	readonly bundles: readonly CashbackBundle[];
}

export interface PendingSubmission {
	readonly id: string;
	readonly bookingId: string;
	readonly taskLabel: string;
	readonly listingTitle: string;
	readonly guestName: string;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly photoUrl: string;
	readonly createdAt: string;
}

export interface FetchOptions {
	readonly fetch?: typeof fetch;
}

export interface CashbackStep {
	readonly key: string;
	readonly art: CashbackArt;
	readonly title: string;
	readonly body: string;
}
