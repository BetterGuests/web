export const SHEET_STAGES = ['peek', 'half', 'full'] as const;
export type SheetStage = (typeof SHEET_STAGES)[number];

export const SHEET_SWIPE_THRESHOLD = 40;
export const SHEET_HALF_RATIO = 0.5;

export interface SheetLayout {
	viewportHeight: number;
	fullTop: number;
	bottomInset: number;
	peekHeight: number;
}

export function sheetTops(layout: SheetLayout): Record<SheetStage, number> {
	const { viewportHeight, fullTop, bottomInset, peekHeight } = layout;
	return {
		full: fullTop,
		half: Math.max(fullTop, viewportHeight * SHEET_HALF_RATIO),
		peek: Math.max(fullTop, viewportHeight - bottomInset - peekHeight)
	};
}

export function stageAfterSwipe(current: SheetStage, deltaY: number): SheetStage {
	const index = SHEET_STAGES.indexOf(current);
	const step = deltaY > SHEET_SWIPE_THRESHOLD ? -1 : deltaY < -SHEET_SWIPE_THRESHOLD ? 1 : 0;
	return SHEET_STAGES[Math.min(SHEET_STAGES.length - 1, Math.max(0, index + step))] ?? current;
}

export function clampSheetTop(top: number, tops: Record<SheetStage, number>): number {
	return Math.min(tops.peek, Math.max(tops.full, top));
}
