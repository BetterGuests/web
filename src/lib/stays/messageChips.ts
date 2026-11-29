import { FILL_INS } from './autoMessages.ts';

export type Detail = (typeof FILL_INS)[number];

export type Segment =
	| { readonly kind: 'text'; readonly text: string }
	| { readonly kind: 'chip'; readonly mark: string; readonly detail: Detail };

export interface Snapshot {
	readonly text: string;
	readonly anchor: number;
	readonly focus: number;
}

export type Direction = 'backward' | 'forward';

const FIRST_MARK = 0xe000;
const MARKS = FILL_INS.map((_, index) => String.fromCharCode(FIRST_MARK + index));
const UNWANTED = new RegExp(`[${MARKS.join('')}\u200B]`, 'g');
const TOKENS = new RegExp(
	FILL_INS.map(({ token }) => token.replace(/[{}]/g, '\\$&')).join('|'),
	'g'
);
const HISTORY_LIMIT = 200;

export function markFor(token: Detail['token']): string {
	return MARKS[FILL_INS.findIndex((detail) => detail.token === token)] ?? '';
}

export function detailFor(mark: string): Detail | undefined {
	return FILL_INS[MARKS.indexOf(mark)];
}

export function toChipText(body: string): string {
	return body
		.replace(/\r\n?/g, '\n')
		.replace(UNWANTED, '')
		.replace(TOKENS, (token) => markFor(token as Detail['token']));
}

export function segmentsOf(text: string): Segment[] {
	const segments: Segment[] = [];
	let run = '';
	for (const character of text) {
		const detail = detailFor(character);
		if (!detail) {
			run += character;
			continue;
		}
		if (run) segments.push({ kind: 'text', text: run });
		run = '';
		segments.push({ kind: 'chip', mark: character, detail });
	}
	if (run) segments.push({ kind: 'text', text: run });
	return segments;
}

function spelledOut(text: string, spell: (detail: Detail) => string): string {
	return segmentsOf(text)
		.map((segment) => (segment.kind === 'text' ? segment.text : spell(segment.detail)))
		.join('');
}

export function toBody(text: string): string {
	return spelledOut(text, (detail) => detail.token);
}

export function toReadableText(text: string): string {
	return spelledOut(text, (detail) => detail.label);
}

export function replaceRange(text: string, start: number, end: number, insert: string): Snapshot {
	const caret = start + insert.length;
	return { text: text.slice(0, start) + insert + text.slice(end), anchor: caret, focus: caret };
}

export function moveRange(text: string, start: number, end: number, target: number): Snapshot {
	if (target >= start && target <= end) return { text, anchor: start, focus: end };
	const moved = text.slice(start, end);
	const rest = text.slice(0, start) + text.slice(end);
	const landing = target > end ? target - moved.length : target;
	return {
		text: rest.slice(0, landing) + moved + rest.slice(landing),
		anchor: landing,
		focus: landing + moved.length
	};
}

export function fitsLimit(before: string, after: string, limit: number): boolean {
	const length = toBody(after).length;
	return length <= limit || length <= toBody(before).length;
}

export function isChipBeside(text: string, start: number, end: number): boolean {
	const around = text.slice(Math.max(0, start - 1), end + 1);
	return MARKS.some((mark) => around.includes(mark));
}

export function deletionNeedsControl(text: string, start: number, end: number): boolean {
	const around = text.slice(Math.max(0, start - 1), end + 1);
	return isChipBeside(text, start, end) || around.includes('\n') || end - start >= text.length;
}

export function widenDeletion(
	text: string,
	caret: number,
	direction: Direction
): { start: number; end: number } {
	const graphemes = new Intl.Segmenter();
	if (direction === 'forward') {
		const next = [...graphemes.segment(text.slice(caret))][0]?.segment ?? '';
		return { start: caret, end: caret + next.length };
	}
	const previous = [...graphemes.segment(text.slice(0, caret))].at(-1)?.segment ?? '';
	return { start: caret - previous.length, end: caret };
}

export class EditHistory {
	private past: Snapshot[] = [];
	private future: Snapshot[] = [];
	private present: Snapshot;
	private merging = false;

	constructor(first: Snapshot) {
		this.present = first;
	}

	record(next: Snapshot, { typing = false } = {}) {
		if (next.text === this.present.text) {
			this.present = next;
			this.merging = false;
			return;
		}
		if (!(typing && this.merging)) {
			this.past = [...this.past, this.present].slice(-HISTORY_LIMIT);
		}
		this.present = next;
		this.future = [];
		this.merging = typing;
	}

	undo(): Snapshot | undefined {
		const previous = this.past.pop();
		if (!previous) return undefined;
		this.future.push(this.present);
		this.present = previous;
		this.merging = false;
		return previous;
	}

	redo(): Snapshot | undefined {
		const next = this.future.pop();
		if (!next) return undefined;
		this.past.push(this.present);
		this.present = next;
		this.merging = false;
		return next;
	}
}
