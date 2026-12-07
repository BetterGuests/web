export type OtterMove = 'yank' | 'tease' | 'scurry' | 'laugh';

export interface SceneFrame {
	move: OtterMove;
	cycle: number;
	at: number;
	pulling: boolean;
	drop: number;
	done: boolean;
}

export interface SceneEdges {
	left: number;
	right: number;
}

type Mark = number | keyof SceneEdges;

const SCREEN_AT = 0.25;
const RIGHT_END = 0.8;
const DROP_MS = 160;

interface Beat {
	move: OtterMove;
	ms: number;
	from: Mark;
	to: Mark;
	loop: number;
}

const BEATS: Beat[] = [
	{ move: 'scurry', ms: 1100, from: 'left', to: SCREEN_AT, loop: 300 },
	{ move: 'yank', ms: 1600, from: SCREEN_AT, to: SCREEN_AT, loop: 1600 },
	{ move: 'yank', ms: 700, from: SCREEN_AT, to: SCREEN_AT, loop: 700 },
	{ move: 'scurry', ms: 800, from: SCREEN_AT, to: RIGHT_END, loop: 260 },
	{ move: 'tease', ms: 3000, from: RIGHT_END, to: RIGHT_END, loop: 3000 },
	{ move: 'laugh', ms: 3000, from: RIGHT_END, to: RIGHT_END, loop: 3000 },
	{ move: 'scurry', ms: 1000, from: RIGHT_END, to: 'right', loop: 280 }
];

const PULL_BEAT = 1;
const THUD_BEAT = 2;

const smooth = (value: number) => value * value * (3 - 2 * value);

export const SCENE_MS = BEATS.reduce((total, beat) => total + beat.ms, 0);

function dropAt(index: number, local: number): number {
	if (index < THUD_BEAT) return 0;
	if (index > THUD_BEAT) return 1;
	return Math.min(1, local / DROP_MS) ** 2;
}

export function sceneAt(elapsed: number, edges: SceneEdges): SceneFrame {
	const place = (mark: Mark) => (typeof mark === 'number' ? mark : edges[mark]);
	let start = 0;
	for (const [index, beat] of BEATS.entries()) {
		const local = Math.max(0, elapsed - start);
		if (elapsed - start < beat.ms) {
			const progress = smooth(local / beat.ms);
			return {
				move: beat.move,
				cycle: index === THUD_BEAT ? 1 : (local % beat.loop) / beat.loop,
				at: place(beat.from) + (place(beat.to) - place(beat.from)) * progress,
				pulling: index === PULL_BEAT,
				drop: dropAt(index, local),
				done: false
			};
		}
		start += beat.ms;
	}
	return { move: 'scurry', cycle: 0, at: edges.right, pulling: false, drop: 1, done: true };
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
