import { fetchBannerUrl, removeBanner, uploadBanner } from '#lib/api/profile.ts';

export const banner: { src: string; userId: string } = $state({ src: '', userId: '' });

let latestRequest = 0;

export async function loadBanner(userId: string): Promise<void> {
	if (banner.userId === userId) return;
	banner.userId = userId;
	const request = ++latestRequest;
	try {
		const src = await fetchBannerUrl();
		if (request === latestRequest) banner.src = src;
	} catch {
		if (request === latestRequest) banner.src = '';
	}
}

export async function saveBanner(blob: Blob): Promise<void> {
	const src = await uploadBanner(blob);
	latestRequest += 1;
	banner.src = src;
}

export async function clearBanner(): Promise<void> {
	await removeBanner();
	latestRequest += 1;
	banner.src = '';
}
