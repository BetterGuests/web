import type { ShareableStay, ShareCard } from '#lib/stays/types.ts';

const DESCRIPTION_LIMIT = 200;
const FALLBACK_IMAGE_PATH = '/social-banner.jpg';

function shortened(text: string): string {
	const flat = text.replace(/\s+/g, ' ').trim();
	if (flat.length <= DESCRIPTION_LIMIT) return flat;
	const cut = flat.slice(0, DESCRIPTION_LIMIT);
	return `${cut.slice(0, cut.lastIndexOf(' ')) || cut}…`;
}

export function listingShareCard(
	stay: ShareableStay,
	origins: { site: string; api: string }
): ShareCard {
	const id = encodeURIComponent(stay.id);
	const [coverAlt = ''] = stay.photoAlts ?? [];
	const cover = `${origins.api.replace(/\/+$/, '')}/api/v1/listings/${id}/cover`;
	return {
		title: [stay.title, stay.location].filter(Boolean).join(' · '),
		description: shortened(stay.quickTake),
		url: new URL(`/stays/${id}`, origins.site).href,
		image: stay.photos.length > 0 ? cover : new URL(FALLBACK_IMAGE_PATH, origins.site).href,
		imageAlt: coverAlt === '' ? stay.title : coverAlt
	};
}
