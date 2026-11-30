import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { failureOf } from '#lib/api/api.ts';
import { getPendingSubmissions } from '#lib/cashback/cashback.ts';
import type { PendingSubmission } from '#lib/cashback/types.ts';
import type { PageLoad } from './$types';

export const ssr = false;

async function waiting(fetchImpl: typeof fetch) {
	try {
		return { items: await getPendingSubmissions({ fetch: fetchImpl }), error: null };
	} catch (error) {
		const items: PendingSubmission[] = [];
		return { items, error: failureOf(error) };
	}
}

export const load: PageLoad = async ({ fetch }) => {
	const found = await waiting(fetch);
	if (!found.error && !found.items.length) redirect(307, resolve('/hosting'));
	return found;
};
