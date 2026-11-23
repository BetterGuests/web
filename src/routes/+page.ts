import { loadStays } from '#lib/stays/stays.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ fetch, parent }) => {
	const stays = loadStays({ fetch, parent });
	stays.catch(() => undefined);
	return { stays };
};
