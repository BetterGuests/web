import type { VerificationStatus } from './types.ts';

export const HANDOFF_LINK_LIFETIME_MS = 55 * 60 * 1000;
export const OPEN_WINDOW_CHECKS = { delays: [5000], repeat: true } as const;
export const CLOSED_WINDOW_CHECKS = { delays: [0, 11000, 20000], repeat: false } as const;

const SETTLED_STATUSES: ReadonlySet<VerificationStatus> = new Set([
	'completed',
	'needs_review',
	'failed',
	'declined',
	'expired'
]);

export interface CheckSchedule {
	readonly delays: readonly number[];
	readonly repeat: boolean;
}

export interface IdCheckWatchOptions extends CheckSchedule {
	read: () => Promise<VerificationStatus>;
	onSettled: (status: VerificationStatus) => void;
}

export interface IdCheckWatch {
	checkNow: () => void;
	stop: () => void;
}

export function isSettled(status: VerificationStatus): boolean {
	return SETTLED_STATUSES.has(status);
}

export function watchIdCheck({
	read,
	onSettled,
	delays,
	repeat
}: IdCheckWatchOptions): IdCheckWatch {
	let stopped = false;
	let reading = false;
	let attempt = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function isStopped(): boolean {
		return stopped;
	}

	function stop() {
		stopped = true;
		clearTimeout(timer);
	}

	function scheduleNext() {
		const delay = delays[attempt] ?? (repeat ? delays.at(-1) : undefined);
		if (stopped || delay === undefined) return;
		clearTimeout(timer);
		timer = setTimeout(() => {
			void check();
		}, delay);
	}

	async function check() {
		if (stopped || reading) return;
		reading = true;
		let status: VerificationStatus | undefined;
		try {
			status = await read();
		} catch (failure) {
			console.warn('Could not check the ID status yet', failure);
		}
		reading = false;
		if (isStopped()) return;
		if (status && isSettled(status)) {
			stop();
			onSettled(status);
			return;
		}
		attempt += 1;
		scheduleNext();
	}

	scheduleNext();

	return {
		checkNow() {
			clearTimeout(timer);
			void check();
		},
		stop
	};
}
