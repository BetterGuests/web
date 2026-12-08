import type { FlightBox } from './originFlight.ts';

const FRESH_MS = 2000;

let pressed: { path: string; box: FlightBox; at: number } | undefined;
const opened = new Map<string, FlightBox>();

export function rememberPress(event: MouseEvent): void {
	if (!(event.target instanceof Element)) return;
	const link = event.target.closest('a[href]');
	if (!(link instanceof HTMLAnchorElement)) return;
	const { left, top, width, height } = link.getBoundingClientRect();
	if (!width || !height) return;
	pressed = { path: link.pathname, box: { left, top, width, height }, at: event.timeStamp };
}

export function openingBox(to: string): FlightBox | undefined {
	const fresh = pressed?.path === to && performance.now() - pressed.at < FRESH_MS;
	const box = fresh ? pressed?.box : undefined;
	if (box) opened.set(to, box);
	else opened.delete(to);
	return box;
}

export function closingBox(from: string): FlightBox | undefined {
	return opened.get(from);
}
