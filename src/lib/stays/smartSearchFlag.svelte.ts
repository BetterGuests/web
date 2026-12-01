import { api } from '#lib/api/api.ts';
import { readField } from '#lib/api/json.ts';
import { isDescription } from '#lib/stays/smartSearch.ts';

const FEATURES_PATH = '/api/v1/features';

export const smartSearchFlag = $state({ on: false });

let asked = false;

export async function loadSmartSearchFlag(): Promise<void> {
	if (asked) return;
	asked = true;
	try {
		smartSearchFlag.on = readField(await api(FEATURES_PATH), 'smart_search') === true;
	} catch {
		asked = false;
	}
}

export function describesTrip(text: string): boolean {
	return smartSearchFlag.on && isDescription(text);
}
