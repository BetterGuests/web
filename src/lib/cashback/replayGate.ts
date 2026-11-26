export type Playback = (done: () => void) => () => void;

export interface ReplayGate {
	readonly request: () => void;
	readonly withdraw: () => void;
	readonly dispose: () => void;
}

export function createReplayGate(play: Playback, restMs: number): ReplayGate {
	let playing = false;
	let queued = false;
	let resting: ReturnType<typeof setTimeout> | undefined;
	let cancel: (() => void) | undefined;

	function start() {
		playing = true;
		cancel = play(finish);
	}

	function finish() {
		playing = false;
		resting = setTimeout(() => {
			resting = undefined;
			if (!queued) return;
			queued = false;
			start();
		}, restMs);
	}

	return {
		request() {
			if (playing) return;
			if (resting === undefined) start();
			else queued = true;
		},
		withdraw() {
			queued = false;
		},
		dispose() {
			clearTimeout(resting);
			cancel?.();
		}
	};
}
