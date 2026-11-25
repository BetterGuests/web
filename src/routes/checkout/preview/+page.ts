import { error } from '@sveltejs/kit';
import { dev } from '$app/env';

export const ssr = false;

export const load = () => {
	if (!dev) error(404, 'Not found');
};
