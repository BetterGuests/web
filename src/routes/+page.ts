import { loadFeaturedStays, loadStays } from '#lib/stays/stays.ts';
import type { Stay } from '#lib/stays/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ fetch, parent }) => {
	const stays = loadStays({ fetch, parent });
	stays.catch(() => undefined);
	const featured = loadFeaturedStays({ fetch, parent }, 'home').catch((): Stay[] => []);
	return { stays, featured };
};
