import type { Visitor } from '#lib/region/types.ts';
import type { OpenListingTool } from '#lib/stays/listingTools.ts';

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
			listingTool?: OpenListingTool;
			reservation?: string;
		}
		interface PageData {
			visitor?: Visitor;
			locked?: boolean;
		}
	}

	interface Window {
		visitors?: { track: (event: string) => void };
	}
}

export {};
