import type { COETMap } from '@coet/map';
import { globePills, spreadOffsets, type GlobePill } from '#lib/gate/globePills.ts';
import { loadStays } from '#lib/stays/stays.ts';
import { formatUsd, nightlyPrice } from '#lib/stays/stayPricing.ts';

export async function loadGlobePills(apiBaseUrl: string): Promise<GlobePill[]> {
	const stays = await loadStays({ fetch, parent: () => Promise.resolve({ apiBaseUrl }) });
	return globePills(
		stays.map((stay) => ({
			id: stay.id,
			title: stay.title,
			city: stay.location,
			lat: stay.lat,
			lon: stay.lon,
			nightly: nightlyPrice(stay),
			image: stay.photos[0] ?? ''
		}))
	);
}

function pillElement(pill: GlobePill) {
	const label = document.createElement('div');
	label.className = 'listing-pill';
	const price = `${formatUsd(pill.nightly)}${pill.count > 1 ? '+' : ''}`;
	const stays = pill.count > 1 ? `${pill.count} stays` : '1 stay';
	label.setAttribute('role', 'img');
	label.setAttribute('aria-label', `${pill.city}, ${stays}, ${price} a night`);
	if (pill.image) {
		const photo = document.createElement('img');
		photo.src = pill.image;
		photo.alt = '';
		photo.draggable = false;
		label.append(photo);
	}
	label.append(price);
	return label;
}

export function addListingPins(created: COETMap, pills: GlobePill[]) {
	const offsets = spreadOffsets(pills.map((pill) => created.project(pill.lat, pill.lon)));
	const markers = pills.map((pill, index) => {
		const holder = document.createElement('div');
		holder.style.pointerEvents = 'none';
		holder.append(pillElement(pill));
		return created.addMarker({
			lat: pill.lat,
			lon: pill.lon,
			element: holder,
			anchor: 'center',
			offset: offsets[index]
		});
	});
	return () => {
		for (const marker of markers) marker.remove();
	};
}
