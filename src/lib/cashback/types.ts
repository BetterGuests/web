export type TaskStatus = 'todo' | 'checking' | 'approved' | 'retake';
export type RefundStatus = 'pending' | 'succeeded' | 'failed';
export type ReviewDecision = 'approve' | 'retake';
export type CashbackArt = 'verify' | 'tasks' | 'review' | 'refund';

export interface CashbackTask {
	readonly key: string;
	readonly label: string;
	readonly hint: string;
	readonly status: TaskStatus;
	readonly note?: string;
	readonly photoUrl?: string;
	readonly submissionId?: string;
}

export interface CashbackBundle {
	readonly key: string;
	readonly label: string;
	readonly amount: number;
	readonly status: TaskStatus;
	readonly refundStatus?: RefundStatus;
	readonly tasks: readonly CashbackTask[];
}

export interface CashbackTrip {
	readonly id: string;
	readonly verified: boolean;
	readonly canEarn: boolean;
	readonly earned: number;
	readonly bundles: readonly CashbackBundle[];
}

export interface Refund {
	readonly bundleKey: string;
	readonly amount: number;
	readonly status: RefundStatus;
}

export interface RefundSummary {
	readonly amount: number;
	readonly status?: RefundStatus;
}

export interface ReviewResult {
	readonly refund?: Refund;
}

export interface HostBooking {
	readonly id: string;
	readonly guestId: string;
	readonly listingTitle: string;
	readonly earned: number;
	readonly bundles: readonly CashbackBundle[];
}

export interface PendingSubmission {
	readonly id: string;
	readonly bookingId: string;
	readonly taskLabel: string;
	readonly listingTitle: string;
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
