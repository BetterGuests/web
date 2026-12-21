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
			nearbyMap?: string;
			requestStep?: 'send';
		}
		interface PageData {
			visitor?: Visitor;
			locked?: boolean;
		}
	}

	interface Window {
		dataLayer?: Record<string, unknown>[];
		__bgLoadGoogle?: () => void;
		posthog?: { capture: (event: string, properties?: Record<string, unknown>) => void };
	}
}

export {};
