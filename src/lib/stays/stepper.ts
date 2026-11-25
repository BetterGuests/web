export interface Limits {
	readonly min: number;
	readonly max: number;
	readonly step: number;
}

export function stepAmount(value: string, direction: 1 | -1, { min, max, step }: Limits): string {
	const current = value.trim() === '' ? Number.NaN : Number(value);
	if (!Number.isFinite(current)) return String(min);
	const position = current / step;
	const next = direction === 1 ? Math.floor(position) + 1 : Math.ceil(position) - 1;
	return String(Math.min(max, Math.max(min, next * step)));
}
