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
	const button = document.createElement('button');
	button.type = 'button';
	button.className = 'listing-pill';
	const price = `${formatUsd(pill.nightly)}${pill.count > 1 ? '+' : ''}`;
	const stays = pill.count > 1 ? `${pill.count} stays` : '1 stay';
	button.title = `${pill.city} · ${stays}`;
	button.setAttribute('aria-label', `${pill.city}, ${stays}, ${price} a night. Drag to move.`);
	if (pill.image) {
		const photo = document.createElement('img');
		photo.src = pill.image;
		photo.alt = '';
		photo.draggable = false;
		button.append(photo);
	}
	button.append(price);
	return button;
}

export function addListingPins(created: COETMap, pills: GlobePill[], onmove: () => void) {
	const offsets = spreadOffsets(pills.map((pill) => created.project(pill.lat, pill.lon)));
	const markers = pills.map((pill, index) => {
		const button = pillElement(pill);
		const holder = document.createElement('div');
		holder.append(button);
		const marker = created.addMarker({
			lat: pill.lat,
			lon: pill.lon,
			element: holder,
			anchor: 'center',
			offset: offsets[index]
		});
		const [dx, dy] = offsets[index] ?? [0, 0];
		let grab: { x: number; y: number } | undefined;
		for (const type of ['mousedown', 'touchstart'] as const) {
			button.addEventListener(
				type,
				(event) => {
					event.stopPropagation();
				},
				{ passive: true }
			);
		}
		button.addEventListener('pointerdown', (event) => {
			const box = button.getBoundingClientRect();
			grab = {
				x: event.clientX - (box.left + box.width / 2),
				y: event.clientY - (box.top + box.height / 2)
			};
			button.setPointerCapture(event.pointerId);
			onmove();
		});
		button.addEventListener('pointermove', (event) => {
			if (!grab) return;
			const frame = created.map.getContainer().getBoundingClientRect();
			marker.move(
				created.unproject(
					event.clientX - frame.left - grab.x - dx,
					event.clientY - frame.top - grab.y - dy
				)
			);
		});
		for (const type of ['pointerup', 'pointercancel'] as const) {
			button.addEventListener(type, () => {
				grab = undefined;
			});
		}
		return marker;
	});
	return () => {
		for (const marker of markers) marker.remove();
	};
}
