import type { PersonaSdk } from '#lib/auth/types.ts';
import type { Visitor } from '#lib/region/types.ts';

declare global {
	namespace App {
		interface Error {
			message: string;
			offline?: boolean;
		}
		interface PageData {
			visitor?: Visitor;
		}
	}

	interface Window {
		Persona?: PersonaSdk;
	}
}

export {};
