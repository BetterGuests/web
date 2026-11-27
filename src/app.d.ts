import type { PersonaSdk } from '#lib/auth/types.ts';
import type { Visitor } from '#lib/region/types.ts';

declare global {
	namespace App {
		interface Error {
			message: string;
			offline?: boolean;
		}
		interface Locals {
			locked: boolean;
		}
		interface PageState {
			checkoutStep?: string;
		}
		interface PageData {
			visitor?: Visitor;
			locked?: boolean;
		}
	}

	interface Window {
		Persona?: PersonaSdk;
		visitors?: { track: (event: string) => void };
	}
}

export {};
