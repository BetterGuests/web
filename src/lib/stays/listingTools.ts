export const LISTING_TOOL_TITLES = {
	photos: 'Photos',
	price: 'Price',
	arrival: 'Arrival',
	welcome: 'Welcome',
	messages: 'Automatic messages',
	block: 'Block dates',
	sync: 'Sync calendars'
} as const;

export type ListingTool = keyof typeof LISTING_TOOL_TITLES;

export interface OpenListingTool {
	listingId: string;
	tool: ListingTool;
}

const EDITOR_PATH = /\/hosting\/listings\/([^/]+)\/(photos|price|arrival|welcome|messages)\/?$/;

export function toolFromPath(pathname: string): OpenListingTool | null {
	const [, listingId, tool] = EDITOR_PATH.exec(pathname) ?? [];
	if (!listingId || !tool) return null;
	return { listingId: decodeURIComponent(listingId), tool: tool as ListingTool };
}
