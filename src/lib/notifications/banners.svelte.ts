import type { ResolvedPathname } from '$app/types';

export interface Banner {
	readonly id: number;
	readonly title: string;
	readonly body: string;
	readonly icon: string;
	readonly round: boolean;
	readonly action?: string;
	readonly href?: ResolvedPathname;
	readonly check?: boolean;
	readonly undo?: () => void;
	readonly undoLabel?: string;
}

export type BannerInput = Omit<Banner, 'id' | 'round'> & {
	readonly round?: boolean;
	readonly ms?: number;
};

export type BannerHold = 'attention' | 'hidden';

interface Countdown {
	handle: ReturnType<typeof setTimeout> | undefined;
	remaining: number;
	startedAt: number;
}

const VISIBLE_MS = 6000;
const MAX_VISIBLE = 3;

export const banners: { items: readonly Banner[] } = $state({ items: [] });

export const bannerDock = $state({ requests: 0 });

export function dockBannersAtBottom(): () => void {
	bannerDock.requests += 1;
	return () => {
		bannerDock.requests -= 1;
	};
}

// eslint-disable-next-line svelte/prefer-svelte-reactivity
const countdowns = new Map<number, Countdown>();
let nextId = 1;
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const holds = new Set<BannerHold>();

function startCountdown(id: number, countdown: Countdown): void {
	countdown.startedAt = Date.now();
	countdown.handle = setTimeout(() => {
		dismissBanner(id);
	}, countdown.remaining);
}

export function dismissBanner(id: number): void {
	const countdown = countdowns.get(id);
	if (countdown?.handle) clearTimeout(countdown.handle);
	countdowns.delete(id);
	banners.items = banners.items.filter((item) => item.id !== id);
	if (banners.items.length === 0) holds.delete('attention');
}

export function undoBanner(id: number): void {
	const banner = banners.items.find((item) => item.id === id);
	dismissBanner(id);
	banner?.undo?.();
}

export function showBanner(input: BannerInput): number {
	const duplicate = banners.items.find(
		(item) => item.title === input.title && item.body === input.body
	);
	if (duplicate) dismissBanner(duplicate.id);
	const id = nextId++;
	const { ms = VISIBLE_MS, ...content } = input;
	const banner: Banner = { ...content, round: content.round ?? false, id };
	const next = [banner, ...banners.items];
	for (const overflow of next.slice(MAX_VISIBLE)) dismissBanner(overflow.id);
	banners.items = next.slice(0, MAX_VISIBLE);
	const countdown: Countdown = { handle: undefined, remaining: ms, startedAt: 0 };
	countdowns.set(id, countdown);
	if (holds.size === 0) startCountdown(id, countdown);
	return id;
}

export function pauseBanners(hold: BannerHold): void {
	const running = holds.size === 0;
	holds.add(hold);
	if (!running) return;
	const now = Date.now();
	for (const countdown of countdowns.values()) {
		if (countdown.handle) clearTimeout(countdown.handle);
		countdown.handle = undefined;
		countdown.remaining = Math.max(0, countdown.remaining - (now - countdown.startedAt));
	}
}

export function resumeBanners(hold: BannerHold): void {
	if (!holds.delete(hold) || holds.size > 0) return;
	for (const [id, countdown] of countdowns) startCountdown(id, countdown);
}
