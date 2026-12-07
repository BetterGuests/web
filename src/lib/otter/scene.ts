export type OtterMove = 'pull' | 'flip' | 'scurry' | 'laugh';

export interface SceneFrame {
	move: OtterMove;
	cycle: number;
	at: number;
	drag: number;
	done: boolean;
}

const OFF_LEFT = -0.3;
const LEFT_END = 0.18;
const RIGHT_END = 0.8;
const OFF_RIGHT = 1.3;
const GRAB_AT = 0.32;

interface Beat {
	move: OtterMove;
	ms: number;
	from: number;
	to: number;
	loop: number;
}

const BEATS: Beat[] = [
	{ move: 'scurry', ms: 900, from: OFF_LEFT, to: GRAB_AT, loop: 300 },
	{ move: 'pull', ms: 1700, from: GRAB_AT, to: LEFT_END, loop: 560 },
	{ move: 'flip', ms: 3000, from: LEFT_END, to: LEFT_END, loop: 3000 },
	{ move: 'scurry', ms: 800, from: LEFT_END, to: RIGHT_END, loop: 260 },
	{ move: 'laugh', ms: 3000, from: RIGHT_END, to: RIGHT_END, loop: 3000 },
	{ move: 'scurry', ms: 700, from: RIGHT_END, to: OFF_RIGHT, loop: 280 }
];

const DRAG_BEAT = 1;

const smooth = (value: number) => value * value * (3 - 2 * value);

export const SCENE_MS = BEATS.reduce((total, beat) => total + beat.ms, 0);

export function sceneAt(elapsed: number): SceneFrame {
	let start = 0;
	for (const [index, beat] of BEATS.entries()) {
		const local = elapsed - start;
		if (local < beat.ms) {
			const progress = smooth(Math.max(0, local) / beat.ms);
			let drag = index > DRAG_BEAT ? 1 : 0;
			if (index === DRAG_BEAT) drag = progress;
			return {
				move: beat.move,
				cycle: (Math.max(0, local) % beat.loop) / beat.loop,
				at: beat.from + (beat.to - beat.from) * progress,
				drag,
				done: false
			};
		}
		start += beat.ms;
	}
	return { move: 'scurry', cycle: 0, at: OFF_RIGHT, drag: 1, done: true };
}

interface TriggerView {
	top: number;
	bottom: number;
	viewportHeight: number;
	phone: boolean;
	pinned: boolean;
}

const PHONE_LINE = 0.5;
const DESKTOP_LINE = 0.3;

export function shouldStart({ top, bottom, viewportHeight, phone, pinned }: TriggerView): boolean {
	if (bottom <= 0 || top >= viewportHeight) return false;
	return pinned || top <= viewportHeight * (phone ? PHONE_LINE : DESKTOP_LINE);
}
