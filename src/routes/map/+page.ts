import { loadStays } from '#lib/stays/stays.ts';
import type { Stay } from '#lib/stays/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, parent }) => {
	try {
		return { stays: await loadStays({ fetch, parent }), failed: false };
	} catch {
		const stays: Stay[] = [];
		return { stays, failed: true };
	}
};
