export interface Anchor {
	readonly top: number;
	readonly right: number;
}

export interface Size {
	readonly width: number;
	readonly height: number;
}

export interface Spot {
	readonly top: number;
	readonly left: number;
}

export const POPOVER_EDGE_GAP = 16;

function keepWithin(value: number, size: number, space: number): number {
	return Math.max(POPOVER_EDGE_GAP, Math.min(value, space - size - POPOVER_EDGE_GAP));
}

export function popoverSpot(anchor: Anchor, popover: Size, viewport: Size): Spot {
	return {
		top: keepWithin(anchor.top, popover.height, viewport.height),
		left: keepWithin(anchor.right - popover.width, popover.width, viewport.width)
	};
}
