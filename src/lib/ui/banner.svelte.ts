import { fetchBannerUrl, removeBanner, uploadBanner } from '#lib/api/profile.ts';

export const banner: { src: string; userId: string } = $state({ src: '', userId: '' });

export async function loadBanner(userId: string): Promise<void> {
	if (banner.userId === userId) return;
	banner.userId = userId;
	try {
		banner.src = await fetchBannerUrl();
	} catch {
		banner.src = '';
	}
}

export async function saveBanner(blob: Blob): Promise<void> {
	banner.src = await uploadBanner(blob);
}

export async function clearBanner(): Promise<void> {
	await removeBanner();
	banner.src = '';
}
