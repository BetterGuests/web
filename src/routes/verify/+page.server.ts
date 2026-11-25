import { PERSONA_ENVIRONMENT_ID } from '$app/env/private';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ personaEnvironmentId: PERSONA_ENVIRONMENT_ID });
