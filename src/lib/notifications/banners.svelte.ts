import type { ResolvedPathname } from '$app/types';

export interface Banner {
	readonly id: number;
	readonly title: string;
	readonly body: string;
	readonly icon: string;
	readonly round: boolean;
	readonly action: string;
	readonly href: ResolvedPathname;
}

export type BannerInput = Omit<Banner, 'id' | 'round'> & { readonly round?: boolean };

interface Countdown {
	handle: ReturnType<typeof setTimeout> | undefined;
	remaining: number;
	startedAt: number;
}

const VISIBLE_MS = 6000;
const MAX_VISIBLE = 3;

export const banners: { items: readonly Banner[] } = $state({ items: [] });

// eslint-disable-next-line svelte/prefer-svelte-reactivity
const countdowns = new Map<number, Countdown>();
let nextId = 1;
let paused = false;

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
}

export function showBanner(input: BannerInput): number {
	const duplicate = banners.items.find(
		(item) => item.title === input.title && item.body === input.body
	);
	if (duplicate) dismissBanner(duplicate.id);
	const id = nextId++;
	const banner: Banner = { ...input, round: input.round ?? false, id };
	const next = [banner, ...banners.items];
	for (const overflow of next.slice(MAX_VISIBLE)) dismissBanner(overflow.id);
	banners.items = next.slice(0, MAX_VISIBLE);
	const countdown: Countdown = { handle: undefined, remaining: VISIBLE_MS, startedAt: 0 };
	countdowns.set(id, countdown);
	if (!paused) startCountdown(id, countdown);
	return id;
}

export function pauseBanners(): void {
	if (paused) return;
	paused = true;
	const now = Date.now();
	for (const countdown of countdowns.values()) {
		if (countdown.handle) clearTimeout(countdown.handle);
		countdown.handle = undefined;
		countdown.remaining = Math.max(0, countdown.remaining - (now - countdown.startedAt));
	}
}

export function resumeBanners(): void {
	if (!paused) return;
	paused = false;
	for (const [id, countdown] of countdowns) startCountdown(id, countdown);
}
