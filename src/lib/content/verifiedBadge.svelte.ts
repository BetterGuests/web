export const verifiedBadge = $state({ isOpen: false });

export function celebrateVerified(): void {
	verifiedBadge.isOpen = true;
}

export function closeVerifiedBadge(): void {
	verifiedBadge.isOpen = false;
}
