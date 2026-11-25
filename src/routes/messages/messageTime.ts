const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export function shortTime(iso: string | undefined, now: number = Date.now()): string {
	if (!iso) return '';
	const then = new Date(iso).getTime();
	const age = now - then;
	if (age < MINUTE_MS) return 'now';
	if (age < HOUR_MS) return `${Math.floor(age / MINUTE_MS)}m`;
	if (age < DAY_MS) return `${Math.floor(age / HOUR_MS)}h`;
	return new Date(then).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function clockTime(iso: string): string {
	return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function dayLabel(iso: string): string {
	return new Date(iso).toLocaleDateString('en-US', {
		weekday: 'long',
		month: 'long',
		day: 'numeric'
	});
}

export function sameDay(a: string, b: string): boolean {
	return new Date(a).toDateString() === new Date(b).toDateString();
}
