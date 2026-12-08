export type NavigationType = 'link' | 'goto' | 'popstate' | 'form' | 'enter' | 'leave';

export type SheetKind = 'rise' | 'drop';

export interface SheetStep {
	readonly layer: 'old' | 'new';
	readonly keyframes: Keyframe[];
	readonly duration: number;
	readonly easing: string;
}

const DETAILS = [
	/^\/stays\/[^/]+\/?$/,
	/^\/trips\/[^/]+\/?$/,
	/^\/trips\/[^/]+\/reservation\/?$/,
	/^\/users\/[^/]+\/?$/,
	/^\/saved\/[^/]+\/?$/
];
const TRIP = /^(\/trips\/[^/]+)\/?$/;
const RESERVATION = /^(\/trips\/[^/]+)\/reservation\/?$/;
const CONVERSATION = /^\/messages\/[^/]+\/?$/;
const INBOX = /^\/messages\/?$/;

const OPEN_MS = 460;
const CLOSE_MS = 300;
const OPEN_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const CLOSE_EASING = 'cubic-bezier(0.4, 0, 1, 1)';
const UNDERLAY_SCALE = 0.985;
const UNDERLAY_BRIGHTNESS = 0.92;
const FADE_MS = 200;

interface Route {
	readonly from: string;
	readonly to: string;
	readonly type: NavigationType;
	readonly narrow: boolean;
}

const detailOf = (path: string) => DETAILS.findIndex((detail) => detail.test(path));

function parentOf(path: string): string | undefined {
	const reservation = RESERVATION.exec(path)?.[1];
	if (reservation) return reservation;
	return TRIP.test(path) ? '/trips' : undefined;
}

export function sheetKind({ from, to, type, narrow }: Route): SheetKind | undefined {
	const leaving = detailOf(from);
	const entering = detailOf(to);
	if (leaving >= 0 && leaving !== entering && (type === 'popstate' || parentOf(from) === to)) {
		return 'drop';
	}
	if (entering >= 0 && leaving !== entering) return 'rise';
	if (!narrow) return undefined;
	if (CONVERSATION.test(to) && !CONVERSATION.test(from)) return 'rise';
	if (CONVERSATION.test(from) && (type === 'popstate' || INBOX.test(to))) return 'drop';
	return undefined;
}

export function fadeSteps(kind: SheetKind): SheetStep[] {
	const [layer, from, to] = kind === 'rise' ? (['new', 0, 1] as const) : (['old', 1, 0] as const);
	return [
		{ layer, keyframes: [{ opacity: from }, { opacity: to }], duration: FADE_MS, easing: 'linear' }
	];
}

export function originSteps(kind: SheetKind, origin: Keyframe): SheetStep[] {
	const covering = { translate: '0 0', clipPath: 'inset(0px 0px round 0px)', opacity: 1 };
	const collapsed = { ...origin, opacity: 0 };
	return kind === 'rise'
		? [{ layer: 'new', keyframes: [collapsed, covering], duration: OPEN_MS, easing: OPEN_EASING }]
		: [{ layer: 'old', keyframes: [covering, collapsed], duration: CLOSE_MS, easing: OPEN_EASING }];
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
					{ translate: '0 0', clipPath: `inset(0px round 0px)` },
					{
						translate: '0 100%',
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
					translate: '0 100%',
					clipPath: `inset(0px round ${radius}px ${radius}px 0 0)`
				},
				{ translate: '0 0', clipPath: 'inset(0px round 0px)' }
			],
			duration: OPEN_MS,
			easing: OPEN_EASING
		},
		underlay(1, UNDERLAY_SCALE)
	];
}
