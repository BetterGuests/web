import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import type { PledgeRole } from '#lib/content/pledge.ts';

const HOST_JOIN_PATH = '/onboarding/step-1-join';

export const pledge = $state<{ open: boolean; role: PledgeRole; asking: boolean }>({
	open: false,
	role: 'guest',
	asking: false
});

let listing = '';
let waiter: ((agreed: boolean) => void) | null = null;

function storageKey(role: PledgeRole, listingId: string): string {
	return listingId ? `bg.pledge.${role}.${listingId}` : `bg.pledge.${role}`;
}

function settle(agreed: boolean): void {
	const pending = waiter;
	waiter = null;
	pending?.(agreed);
}

export function hasPledged(role: PledgeRole, listingId = ''): boolean {
	try {
		return localStorage.getItem(storageKey(role, listingId)) === '1';
	} catch {
		return false;
	}
}

export function requestPledge(role: PledgeRole, listingId = ''): Promise<boolean> {
	if (hasPledged(role, listingId)) return Promise.resolve(true);
	settle(false);
	return new Promise((resolvePledge) => {
		waiter = resolvePledge;
		listing = listingId;
		pledge.role = role;
		pledge.asking = true;
		pledge.open = true;
	});
}

export function reviewPledge(role: PledgeRole): void {
	settle(false);
	pledge.role = role;
	pledge.asking = false;
	pledge.open = true;
}

export function agreeToPledge(): void {
	try {
		localStorage.setItem(storageKey(pledge.role, listing), '1');
	} catch {
		void 0;
	}
	pledge.open = false;
	settle(true);
}

export function closePledge(): void {
	pledge.open = false;
	settle(false);
}

export function pledgeBeforeHosting(event: MouseEvent): void {
	if (event.defaultPrevented || event.button !== 0) return;
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	if (!(event.target instanceof Element)) return;
	const anchor = event.target.closest('a[href]');
	if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank') return;
	const joinPath = resolve(HOST_JOIN_PATH);
	if (anchor.origin !== window.location.origin || anchor.pathname !== joinPath) return;
	if (window.location.pathname.startsWith('/onboarding') || hasPledged('host')) return;
	event.preventDefault();
	void requestPledge('host').then((agreed) => (agreed ? goto(joinPath) : undefined));
}
