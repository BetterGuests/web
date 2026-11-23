import { PERSONA_ENVIRONMENT_ID } from '$app/env/private';

/** @type {import('./$types').PageServerLoad} */
export function load() {
	return { personaEnvironmentId: PERSONA_ENVIRONMENT_ID };
}
