import { redirect } from '@sveltejs/kit';
import { NATIVE_ID_CHECK, PERSONA_ENVIRONMENT_ID } from '$app/env/private';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	// The native ID check replaces Persona. Once it's on, every link to
	// /verify (host gates, booking, account) lands on it, keeping ?next=.
	if (NATIVE_ID_CHECK) redirect(307, `/verify/id${url.search}`);
	return { personaEnvironmentId: PERSONA_ENVIRONMENT_ID };
};
