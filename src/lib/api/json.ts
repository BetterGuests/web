import type { JsonRecord } from '#lib/api/types.ts';

export function isRecord(value: unknown): value is JsonRecord {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readField(value: unknown, key: string): unknown {
	return isRecord(value) ? value[key] : undefined;
}

export function readString(value: unknown, key: string, fallback = ''): string {
	const field = readField(value, key);
	return typeof field === 'string' ? field : fallback;
}

export function readOptionalString(value: unknown, key: string): string | undefined {
	const field = readField(value, key);
	return typeof field === 'string' && field ? field : undefined;
}

export function readNumber(value: unknown, key: string, fallback = 0): number {
	const field = readField(value, key);
	return typeof field === 'number' ? field : fallback;
}

export function readOptionalNumber(value: unknown, key: string): number | undefined {
	const field = readField(value, key);
	return typeof field === 'number' ? field : undefined;
}

export function readBoolean(value: unknown, key: string): boolean {
	return Boolean(readField(value, key));
}

export function readArray(value: unknown, key: string): unknown[] {
	const field = readField(value, key);
	return Array.isArray(field) ? (field as unknown[]) : [];
}
