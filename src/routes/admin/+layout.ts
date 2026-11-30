import { error } from '@sveltejs/kit';
import { browser } from '$app/env';
import { isHiddenFromViewer } from '#lib/admin/gate.ts';
import { isSignedIn } from '#lib/api/api.ts';
import { fetchIsAdmin } from '#lib/api/proofs.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ fetch }) => {
	if (!browser || !(await isSignedIn())) return;
	if (await isHiddenFromViewer(() => fetchIsAdmin(fetch))) error(404, 'Not found');
};
