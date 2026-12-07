import { unpackPad } from './rollback.ts';
import { STATS, newFight, stepFight, type FighterId } from './rules.ts';
import { stageForMatch } from './stages.ts';

/** Ten minutes. Longer matches are played as normal but not checked. */
export const MAX_REPLAY = 60 * 60 * 10;

export interface Recording {
	match: number;
	fighters: [FighterId, FighterId];
	/** One character per tick for each player. */
	pads: [string, string];
}

export const packPads = (pads: readonly number[]): string =>
	pads.map((pad) => String.fromCharCode(pad + 32)).join('');

export function replay({ match, fighters, pads: [first, second] }: Recording): number | null {
	const fight = newFight(...fighters);
	fight.stage = stageForMatch(match);
	for (let i = 0; i < first.length; i++) {
		stepFight(fight, [unpackPad(first.charCodeAt(i) - 32), unpackPad(second.charCodeAt(i) - 32)]);
	}
	return fight.winner;
}

export function readRecording(value: unknown): Recording | null {
	if (typeof value !== 'object' || value === null) return null;
	const { match, fighters, pads } = value as Record<string, unknown>;
	if (typeof match !== 'number' || !Number.isSafeInteger(match) || match < 1) return null;
	if (!Array.isArray(fighters) || fighters.length !== 2 || !fighters.every(isFighter)) return null;
	if (!Array.isArray(pads) || pads.length !== 2 || !pads.every(isPads)) return null;
	const [a, b] = fighters as [FighterId, FighterId];
	const [first, second] = pads as [string, string];
	if (first.length !== second.length) return null;
	return { match, fighters: [a, b], pads: [first, second] };
}

const isPads = (value: unknown): value is string =>
	typeof value === 'string' && value.length <= MAX_REPLAY && /^[ -\u009f]+$/.test(value);

export const isFighter = (value: unknown): value is FighterId =>
	typeof value === 'string' && Object.hasOwn(STATS, value);
