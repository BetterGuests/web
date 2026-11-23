import { loadStays } from '#lib/stays/stays.ts';
import type { Stay } from '#lib/stays/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params, fetch, parent }) => ({
	id: params.id,
	stays: loadStays({ fetch, parent }).catch((): Stay[] => [])
});
