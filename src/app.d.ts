import type { PersonaSdk } from '#lib/auth/types.ts';

declare global {
	interface Window {
		Persona?: PersonaSdk;
	}
}

export {};
