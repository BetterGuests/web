import type { PersonaSdk } from '#lib/auth/types.ts';

declare global {
	namespace App {
		interface Error {
			message: string;
			offline?: boolean;
		}
	}

	interface Window {
		Persona?: PersonaSdk;
	}
}

export {};
