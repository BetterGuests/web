import { api } from '#lib/api/api.ts';
import { NO_RULES, parseStayRules, type StayRules } from '#lib/stays/stayRules.ts';

const FRESH_MS = 120_000;

interface Kept {
	readonly until: number;
	readonly rules: Promise<StayRules>;
}

const kept = new Map<string, Kept>();

export function loadStayRules(listingId: string): Promise<StayRules> {
	const known = kept.get(listingId);
	if (known && Date.now() < known.until) return known.rules;
	const rules = api(`/api/v1/listings/${encodeURIComponent(listingId)}/stay-rules`)
		.then(parseStayRules)
		.catch((failure: unknown) => {
			console.warn('Could not load the host’s stay rules', failure);
			kept.delete(listingId);
			return NO_RULES;
		});
	kept.set(listingId, { until: Date.now() + FRESH_MS, rules });
	return rules;
}
