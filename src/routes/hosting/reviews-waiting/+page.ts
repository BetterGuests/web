import { failureOf } from '#lib/api/api.ts';
import { getPendingSubmissions } from '#lib/cashback/cashback.ts';
import type { PendingSubmission } from '#lib/cashback/types.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ fetch }) => {
	try {
		return { items: await getPendingSubmissions({ fetch }), error: null };
	} catch (error) {
		const items: PendingSubmission[] = [];
		return { items, error: failureOf(error) };
	}
};
