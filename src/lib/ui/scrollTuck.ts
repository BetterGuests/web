export interface ScrollTuck {
	readonly anchor: number;
	readonly tucked: boolean;
}

const ALWAYS_SHOWN_PX = 96;
const MIN_TRAVEL_PX = 8;

export const SHOWN: ScrollTuck = { anchor: 0, tucked: false };

export function nextScrollTuck(previous: ScrollTuck, scrollY: number): ScrollTuck {
	if (scrollY <= ALWAYS_SHOWN_PX) return { anchor: scrollY, tucked: false };
	if (Math.abs(scrollY - previous.anchor) < MIN_TRAVEL_PX) return previous;
	return { anchor: scrollY, tucked: scrollY > previous.anchor };
}
