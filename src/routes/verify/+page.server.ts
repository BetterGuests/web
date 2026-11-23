import { PERSONA_ENVIRONMENT_ID } from '$env/static/private';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ personaEnvironmentId: PERSONA_ENVIRONMENT_ID });
