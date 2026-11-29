import { error } from '@sveltejs/kit';
import { NATIVE_ID_CHECK } from '$app/env/private';
import type { PageServerLoad } from './$types';

// The native ID check stays off until legal review signs off
// (server docs/identity/LEGAL_REVIEW_CHECKLIST.md).
export const load: PageServerLoad = () => {
	if (!NATIVE_ID_CHECK) error(404, 'Not found');
	return {};
};
