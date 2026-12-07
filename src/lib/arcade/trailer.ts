import { LOOKS } from './art.ts';
import { newFight, type Fighter, type FighterId, type MoveName } from './rules.ts';
import { write } from './text.ts';

/** The looping promo on the error page's arcade screen. */

const ROSTER = 210;
const HERO = ROSTER + 150;
const ACTION = HERO + 330;
const LOGO = ACTION + 170;
/** The frame shown to people who ask for less motion. */
export const STILL_FRAME = ACTION + 80;

const CAST: readonly FighterId[] = [
	'beaver',
	'raccoon',
	'flamingo',
	'bear',
	'frog',
	'goose',
	'moose'
];
const CARD = ROSTER / CAST.length;
const CARD_COLORS = ['#b5501f', '#2f5d9c', '#1f8a86', '#7a3d94', '#a8356b', '#2f7d4f', '#b5791f'];
const CAPTIONS = ['HIT HARD', 'SEND THEM FLYING', 'DO NOT FALL'];

interface Tools {
	/** Copies a piece of the live computer fight onto the screen. */
	action: () => void;
	puppet: (f: Fighter, x: number, y: number, scale: number, cheering: boolean) => void;
}

function model(id: FighterId, move: MoveName | null = null, moveTick = 0): Fighter {
	const [fighter] = newFight(id).fighters;
	if (!fighter) throw new Error('A fight needs a fighter');
	return Object.assign(fighter, { move, moveTick });
}

function rays(ctx: CanvasRenderingContext2D, wide: number, tall: number, t: number): void {
	ctx.fillStyle = '#7d2d78';
	ctx.fillRect(0, 0, wide, tall);
	for (let i = 0; i < 26; i++) {
		const long = 30 + ((i * 37) % 50);
		const x = wide - ((t * (5 + (i % 4)) + i * 53) % (wide + long));
		ctx.fillStyle = i % 3 === 0 ? '#ffb066' : i % 3 === 1 ? '#f55d0a' : '#b83b70';
		ctx.fillRect(Math.round(x), (i * 29) % tall, long, i % 3 === 0 ? 1 : 3);
	}
}

export function drawTrailer(
	ctx: CanvasRenderingContext2D,
	wide: number,
	tall: number,
	tick: number,
	tools: Tools
): void {
	const t = tick % LOGO;
	const mid = wide / 2;
	const gold = { color: '#fff2a8', lower: '#ffb52e', align: 'center' } as const;
	const white = { color: '#ffffff', align: 'center' } as const;
	const orange = { color: '#ffb066', lower: '#f55d0a', align: 'center' } as const;

	if (t < ROSTER) {
		// One fighter at a time, each filling the screen.
		const index = Math.floor(t / CARD);
		const id = CAST[index] ?? 'beaver';
		const age = t - index * CARD;
		ctx.fillStyle = CARD_COLORS[index] ?? '#7d2d78';
		ctx.fillRect(0, 0, wide, tall);
		ctx.fillStyle = 'rgb(28 18 38 / 0.28)';
		for (let y = 0; y < tall; y += 8) ctx.fillRect(0, y, wide, 4);
		const slide = Math.round(Math.max(0, 9 - age) ** 2);
		tools.puppet(model(id, 'side', age > 11 ? 13 : 2), mid - 14 - slide, tall - 6, 2, false);
		write(ctx, LOOKS[id].name, mid + slide, 7, { ...white, scale: 2 });
	} else if (t < HERO) {
		const age = t - ROSTER;
		if (age < 36) {
			ctx.fillStyle = '#1c1226';
			ctx.fillRect(0, 0, wide, tall);
			write(ctx, 'AND ONE VERY', mid, tall / 2 - 14, white);
			write(ctx, 'ANGRY OTTER', mid, tall / 2 + 2, orange);
			return;
		}
		rays(ctx, wide, tall, age);
		const swing = (age - 36) % 38;
		const f = swing < 12 ? model('otter', 'side', 2) : model('otter', 'side', 13);
		const lunge = swing >= 12 && swing < 20 ? 5 : 0;
		tools.puppet(f, mid - 22 + lunge, tall + 2, 2, false);
		write(ctx, 'OTTER', mid, 4, { ...gold, scale: 2 });
	} else if (t < ACTION) {
		tools.action();
		const part = Math.min(2, Math.floor((t - HERO) / 110));
		write(ctx, CAPTIONS[part] ?? '', mid, tall - 17, gold);
	} else {
		const age = t - ACTION;
		rays(ctx, wide, tall, age / 4);
		ctx.fillStyle = 'rgb(28 18 38 / 0.45)';
		ctx.fillRect(0, 0, wide, tall);
		tools.puppet(model('otter'), mid, tall + 4, 1, true);
		const drop = Math.round(Math.max(0, 10 - age) ** 2);
		write(ctx, 'LOST &', mid, 7 - drop, { ...gold, scale: 2 });
		write(ctx, 'POUND', mid, 29 - drop, { ...orange, scale: 3 });
	}
}
