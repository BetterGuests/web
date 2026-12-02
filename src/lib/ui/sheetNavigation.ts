export type NavigationType = 'link' | 'goto' | 'popstate' | 'form' | 'enter' | 'leave';

export type SheetKind = 'grow' | 'rise' | 'drop';

export interface Box {
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
	readonly left: number;
}

export interface Viewport {
	readonly width: number;
	readonly height: number;
}

export interface SheetStep {
	readonly layer: 'old' | 'new';
	readonly keyframes: Keyframe[];
	readonly duration: number;
	readonly easing: string;
}

const STAY = /^\/stays\/[^/]+\/?$/;
const CONVERSATION = /^\/messages\/[^/]+\/?$/;
const INBOX = /^\/messages\/?$/;

const OPEN_MS = 460;
const CLOSE_MS = 300;
const OPEN_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const CLOSE_EASING = 'cubic-bezier(0.4, 0, 1, 1)';
const SETTLE_LIFT_PX = 32;
const UNDERLAY_SCALE = 0.96;
const UNDERLAY_BRIGHTNESS = 0.8;

interface Route {
	readonly from: string;
	readonly to: string;
	readonly type: NavigationType;
	readonly narrow: boolean;
}

/**
 * Which sheet motion a navigation gets, if any. A listing grows out of whatever was clicked and
 * a conversation rises from the bottom on narrow screens. Going back from either one drops the
 * sheet away again.
 */
export function sheetKind({ from, to, type, narrow }: Route): SheetKind | undefined {
	if (STAY.test(to) && !STAY.test(from)) return 'grow';
	if (STAY.test(from) && !STAY.test(to) && type === 'popstate') return 'drop';
	if (!narrow) return undefined;
	if (CONVERSATION.test(to) && !CONVERSATION.test(from)) return 'rise';
	if (CONVERSATION.test(from) && (type === 'popstate' || INBOX.test(to))) return 'drop';
	return undefined;
}

const inset = (box: Box, view: Viewport, radius: number): string =>
	`inset(${box.top}px ${view.width - box.right}px ${view.height - box.bottom}px ${box.left}px round ${radius}px)`;

export function sheetSteps(
	kind: SheetKind,
	origin: Box | undefined,
	view: Viewport,
	radius: number
): SheetStep[] {
	const full = inset({ top: 0, right: view.width, bottom: view.height, left: 0 }, view, 0);
	const underlay = (from: number, to: number) => ({
		layer: 'old' as const,
		keyframes: [
			{
				transform: `scale(${from})`,
				filter: `brightness(${from === 1 ? 1 : UNDERLAY_BRIGHTNESS})`
			},
			{ transform: `scale(${to})`, filter: `brightness(${to === 1 ? 1 : UNDERLAY_BRIGHTNESS})` }
		],
		duration: kind === 'drop' ? CLOSE_MS : OPEN_MS,
		easing: kind === 'drop' ? CLOSE_EASING : OPEN_EASING
	});

	if (kind === 'drop') {
		return [
			{
				layer: 'old',
				keyframes: [
					{ transform: 'translateY(0)', clipPath: `inset(0px round 0px)` },
					{
						transform: 'translateY(100%)',
						clipPath: `inset(0px round ${radius}px ${radius}px 0 0)`
					}
				],
				duration: CLOSE_MS,
				easing: CLOSE_EASING
			}
		];
	}

	if (kind === 'rise' || !origin) {
		return [
			{
				layer: 'new',
				keyframes: [
					{
						transform: 'translateY(100%)',
						clipPath: `inset(0px round ${radius}px ${radius}px 0 0)`
					},
					{ transform: 'translateY(0)', clipPath: full }
				],
				duration: OPEN_MS,
				easing: OPEN_EASING
			},
			underlay(1, UNDERLAY_SCALE)
		];
	}

	return [
		{
			layer: 'new',
			keyframes: [
				{ transform: `translateY(${SETTLE_LIFT_PX}px)`, clipPath: inset(origin, view, radius) },
				{ transform: 'translateY(0)', clipPath: full }
			],
			duration: OPEN_MS,
			easing: OPEN_EASING
		},
		underlay(1, UNDERLAY_SCALE)
	];
}
