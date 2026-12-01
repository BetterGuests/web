import { api } from '#lib/api/api.ts';
import { toInterpretation } from '#lib/stays/smartSearch.ts';
import type { Interpretation } from '#lib/stays/types.ts';

const INTERPRET_PATH = '/api/v1/search/interpret';

export async function interpretSearch(query: string, today: string): Promise<Interpretation> {
	return toInterpretation(await api(INTERPRET_PATH, { method: 'POST', body: { query, today } }));
}
