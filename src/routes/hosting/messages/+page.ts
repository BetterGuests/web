import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

export const ssr = false;

export function load() {
	redirect(308, resolve('/messages'));
}
