const BACKDROP_SPEED = 0.5;

export function backdropDrift(scrollY: number, backdropHeight: number): number {
	const travelled = Math.min(Math.max(scrollY, 0), backdropHeight);
	return travelled * (1 - BACKDROP_SPEED);
}
