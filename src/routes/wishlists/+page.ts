import { loadFeaturedStays, loadStays } from '#lib/stays/stays.ts';
import type { Stay } from '#lib/stays/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ fetch, parent }) => ({
	stays: loadStays({ fetch, parent }).catch((): Stay[] => []),
	featured: loadFeaturedStays({ fetch, parent }, 'saved').catch((): Stay[] => [])
});
