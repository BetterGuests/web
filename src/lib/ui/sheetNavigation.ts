export type NavigationType = 'link' | 'goto' | 'popstate' | 'form' | 'enter' | 'leave';

export type SheetKind = 'rise' | 'drop';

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
const UNDERLAY_SCALE = 0.96;
const UNDERLAY_BRIGHTNESS = 0.8;

interface Route {
	readonly from: string;
	readonly to: string;
	readonly type: NavigationType;
	readonly narrow: boolean;
}

export function sheetKind({ from, to, type, narrow }: Route): SheetKind | undefined {
	if (STAY.test(to) && !STAY.test(from)) return 'rise';
	if (STAY.test(from) && !STAY.test(to) && type === 'popstate') return 'drop';
	if (!narrow) return undefined;
	if (CONVERSATION.test(to) && !CONVERSATION.test(from)) return 'rise';
	if (CONVERSATION.test(from) && (type === 'popstate' || INBOX.test(to))) return 'drop';
	return undefined;
}

export function sheetSteps(kind: SheetKind, radius: number): SheetStep[] {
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

	return [
		{
			layer: 'new',
			keyframes: [
				{
					transform: 'translateY(100%)',
					clipPath: `inset(0px round ${radius}px ${radius}px 0 0)`
				},
				{ transform: 'translateY(0)', clipPath: 'inset(0px round 0px)' }
			],
			duration: OPEN_MS,
			easing: OPEN_EASING
		},
		underlay(1, UNDERLAY_SCALE)
	];
}
