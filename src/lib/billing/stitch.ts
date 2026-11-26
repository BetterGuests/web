export interface PocketShape {
	width: number;
	height: number;
	notchHalfWidth: number;
	notchDepth: number;
}

const INSET = 10;
const TOP_RADIUS = 8;
const BOTTOM_RADIUS = 24;

export function pocketStitchPath(shape: PocketShape): string {
	const { width, height, notchHalfWidth, notchDepth } = shape;
	const left = INSET;
	const top = INSET;
	const right = width - INSET;
	const bottom = height - INSET;
	const radiusX = notchHalfWidth + INSET;
	const radiusY = notchDepth + INSET;
	const reach = radiusX * Math.sqrt(1 - (INSET / radiusY) ** 2);
	const middle = width / 2;

	return [
		`M ${left + TOP_RADIUS} ${top}`,
		`H ${middle - reach}`,
		`A ${radiusX} ${radiusY} 0 0 0 ${middle + reach} ${top}`,
		`H ${right - TOP_RADIUS}`,
		`Q ${right} ${top} ${right} ${top + TOP_RADIUS}`,
		`V ${bottom - BOTTOM_RADIUS}`,
		`Q ${right} ${bottom} ${right - BOTTOM_RADIUS} ${bottom}`,
		`H ${left + BOTTOM_RADIUS}`,
		`Q ${left} ${bottom} ${left} ${bottom - BOTTOM_RADIUS}`,
		`V ${top + TOP_RADIUS}`,
		`Q ${left} ${top} ${left + TOP_RADIUS} ${top}`,
		'Z'
	].join(' ');
}
