import type { StayPhase } from '#lib/trips/types.ts';

export const JOURNEY_STEPS = ['Booked', 'Check in', 'Stay', 'Check out', 'Review'] as const;

const STEP_OF_PHASE: Readonly<Record<StayPhase, number>> = {
	awaiting_confirmation: 0,
	upcoming: 0,
	arrival_ready: 1,
	check_in_open: 1,
	checked_in: 2,
	checked_out: 3,
	completed: 4,
	cancelled: -1
};

export function journeyStep(phase: StayPhase, reviewed: boolean): number {
	if (phase === 'completed' && reviewed) return JOURNEY_STEPS.length;
	return STEP_OF_PHASE[phase];
}

const MAX_ITEMS = 6;
const MAX_ITEM_LENGTH = 90;
const BULLET = /^\s*(?:[-*•·]|\d+[.)])\s*/;

export const DEFAULT_CHECKOUT_ITEMS: readonly string[] = [
	'Pack your things. Check drawers, chargers and the shower.',
	'Close the windows and turn off the lights.',
	'Lock up and leave the keys where your host asked.'
];

function sentences(text: string): string[] {
	return text.split(/(?<=[.!?])\s+(?=[A-Z])/);
}

export function checkoutChecklist(instructions: string): string[] {
	const lines = instructions
		.split(/\n+/)
		.map((line) => line.replace(BULLET, '').trim())
		.filter(Boolean);
	const pieces = lines.length > 1 ? lines : sentences(lines[0] ?? '');
	const items = pieces
		.map((piece) => piece.trim())
		.filter((piece) => piece.length > 1)
		.map((piece) =>
			piece.length > MAX_ITEM_LENGTH ? `${piece.slice(0, MAX_ITEM_LENGTH - 1).trimEnd()}…` : piece
		);
	return items.length ? items.slice(0, MAX_ITEMS) : [...DEFAULT_CHECKOUT_ITEMS];
}
