import { isRecord, readArray, readOptionalString, readString } from '#lib/api/json.ts';

export interface PmsLink {
	provider: string;
	connectedAt: string;
	lastImportedAt: string | null;
}

export function parsePmsLinks(json: unknown): PmsLink[] {
	const links: PmsLink[] = [];
	for (const item of readArray(json, 'connections')) {
		if (!isRecord(item)) continue;
		const provider = readString(item, 'provider');
		if (!provider) continue;
		links.push({
			provider,
			connectedAt: readString(item, 'connected_at'),
			lastImportedAt: readOptionalString(item, 'last_imported_at') ?? null
		});
	}
	return links;
}

function day(iso: string, locale: string, timeZone?: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return '';
	return date.toLocaleDateString(locale, {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone
	});
}

export function linkLabel(link: PmsLink, locale = 'en-US', timeZone?: string): string {
	const imported = link.lastImportedAt ? day(link.lastImportedAt, locale, timeZone) : '';
	if (imported) return `Last imported ${imported}`;
	const linked = day(link.connectedAt, locale, timeZone);
	return linked ? `Linked ${linked}` : 'Linked';
}
