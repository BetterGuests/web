export interface CheckoutRequest {
	readonly listingId: string;
	readonly title: string;
	readonly location: string;
	readonly photo?: string;
	readonly rating: number | null;
	readonly reviewCount: number;
	readonly start: string;
	readonly end: string;
	readonly guests: number;
	readonly earnsMoneyBack: boolean;
}

interface CheckoutState {
	isOpen: boolean;
	session: number;
	request: CheckoutRequest | null;
}

export const checkout: CheckoutState = $state({ isOpen: false, session: 0, request: null });

export function openCheckout(request: CheckoutRequest): void {
	checkout.request = request;
	checkout.session += 1;
	checkout.isOpen = true;
}

export function closeCheckout(): void {
	checkout.isOpen = false;
}
