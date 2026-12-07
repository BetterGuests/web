export type OtterMove = 'drag' | 'tease' | 'scurry' | 'crawl' | 'laugh';

export interface SceneFrame {
	move: OtterMove;
	cycle: number;
	at: number;
	mirrored: boolean;
	pull: number;
	landed: boolean;
	done: boolean;
}

export interface SceneEdges {
	left: number;
	right: number;
	grab: number;
	release: number;
	taunt: number;
}

interface Beat {
	move: OtterMove;
	ms: number;
	from: keyof SceneEdges;
	to: keyof SceneEdges;
	loop: number;
}

const BEATS: Beat[] = [
	{ move: 'crawl', ms: 1900, from: 'left', to: 'grab', loop: 620 },
	{ move: 'drag', ms: 2200, from: 'grab', to: 'release', loop: 550 },
	{ move: 'crawl', ms: 900, from: 'release', to: 'taunt', loop: 620 },
	{ move: 'tease', ms: 3000, from: 'taunt', to: 'taunt', loop: 3000 },
	{ move: 'laugh', ms: 3000, from: 'taunt', to: 'taunt', loop: 3000 },
	{ move: 'crawl', ms: 1500, from: 'taunt', to: 'right', loop: 620 }
];

const DRAG_BEAT = 1;

const smooth = (value: number) => value * value * (3 - 2 * value);

export const SCENE_MS = BEATS.reduce((total, beat) => total + beat.ms, 0);

export function sceneAt(elapsed: number, edges: SceneEdges): SceneFrame {
	let start = 0;
	for (const [index, beat] of BEATS.entries()) {
		const local = Math.max(0, elapsed - start);
		if (elapsed - start < beat.ms) {
			const progress = smooth(local / beat.ms);
			return {
				move: beat.move,
				cycle: (local % beat.loop) / beat.loop,
				at: edges[beat.from] + (edges[beat.to] - edges[beat.from]) * progress,
				mirrored: index === DRAG_BEAT,
				pull: index < DRAG_BEAT ? 0 : index > DRAG_BEAT ? 1 : progress,
				landed: index > DRAG_BEAT,
				done: false
			};
		}
		start += beat.ms;
	}
	return {
		move: 'crawl',
		cycle: 0,
		at: edges.right,
		mirrored: false,
		pull: 1,
		landed: true,
		done: true
	};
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
