<script lang="ts">
	import { tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import HostIcon from '#lib/components/HostIcon.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { MAX_PHOTOS, PHOTO_ACCEPT } from '#lib/stays/listingMedia.ts';
	import { movedTo, photoBadge, sameOrder } from '#lib/stays/photoOrder.ts';
	import { motionMs } from '#lib/ui/motion.ts';

	interface Photo {
		readonly id: string;
		readonly url: string;
		readonly altText: string;
	}

	interface Props {
		photos: readonly Photo[];
		pending: number;
		sortable: boolean;
		onadd: (files: File[]) => void;
		onremove: (photoId: string) => void;
		onreorder: (photoIds: string[]) => void;
	}

	let { photos, pending, sortable, onadd, onremove, onreorder }: Props = $props();

	const MOUSE_DRAG_DISTANCE = 6;
	const TOUCH_SCROLL_DISTANCE = 10;
	const TOUCH_HOLD_MS = 280;

	interface Grab {
		id: string;
		pointerId: number;
		touch: boolean;
		startX: number;
		startY: number;
		shareX: number;
		shareY: number;
		holdTimer?: ReturnType<typeof setTimeout>;
	}

	let gridElement = $state<HTMLUListElement>();
	let order = $state<string[] | null>(null);
	let liftedId = $state('');
	let lift = $state({ x: 0, y: 0 });
	let announcement = $state('');
	let grab: Grab | null = null;
	let pointer = { x: 0, y: 0 };

	const ids = $derived(photos.map((photo) => photo.id));
	const shown = $derived(
		order ? order.flatMap((id) => photos.filter((photo) => photo.id === id)) : [...photos]
	);

	function tileOf(id: string): HTMLElement | null {
		return gridElement?.querySelector<HTMLElement>(`[data-photo-id="${CSS.escape(id)}"]`) ?? null;
	}

	function followPointer() {
		const tile = tileOf(liftedId);
		if (!tile || !gridElement || !grab) return;
		const gridBox = gridElement.getBoundingClientRect();
		lift = {
			x: pointer.x - gridBox.left - grab.shareX * tile.offsetWidth - tile.offsetLeft,
			y: pointer.y - gridBox.top - grab.shareY * tile.offsetHeight - tile.offsetTop
		};
	}

	function press(event: PointerEvent, id: string) {
		if (!sortable || event.button !== 0 || (event.target as Element).closest('button')) return;
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const touch = event.pointerType === 'touch';
		grab = {
			id,
			pointerId: event.pointerId,
			touch,
			startX: event.clientX,
			startY: event.clientY,
			shareX: (event.clientX - box.left) / box.width,
			shareY: (event.clientY - box.top) / box.height
		};
		pointer = { x: event.clientX, y: event.clientY };
		if (touch) grab.holdTimer = setTimeout(liftTile, TOUCH_HOLD_MS);
	}

	function liftTile() {
		if (!grab) return;
		order = [...ids];
		liftedId = grab.id;
		followPointer();
	}

	async function move(event: PointerEvent) {
		if (grab?.pointerId !== event.pointerId) return;
		pointer = { x: event.clientX, y: event.clientY };
		const travelled = Math.hypot(event.clientX - grab.startX, event.clientY - grab.startY);
		if (!liftedId) {
			if (grab.touch && travelled > TOUCH_SCROLL_DISTANCE) release();
			else if (!grab.touch && travelled > MOUSE_DRAG_DISTANCE) liftTile();
			return;
		}
		const over = document
			.elementsFromPoint(event.clientX, event.clientY)
			.map((element) => element.closest<HTMLElement>('[data-photo-id]'))
			.find((tile) => tile && tile.dataset.photoId !== liftedId);
		const targetId = over?.dataset.photoId;
		if (order && targetId) {
			order = movedTo(order, order.indexOf(liftedId), order.indexOf(targetId));
			await tick();
		}
		followPointer();
	}

	function release() {
		if (grab?.holdTimer) clearTimeout(grab.holdTimer);
		const finished = order;
		const movedId = liftedId;
		grab = null;
		order = null;
		liftedId = '';
		lift = { x: 0, y: 0 };
		if (finished && movedId && !sameOrder(finished, ids)) {
			announce(movedId, finished);
			onreorder(finished);
		}
	}

	function announce(id: string, next: readonly string[]) {
		const place = next.indexOf(id) + 1;
		announcement = place === 1 ? 'Moved to the cover' : `Moved to position ${place}`;
	}

	function nudge(event: KeyboardEvent, index: number) {
		if (!sortable) return;
		const targets: Record<string, number> = {
			ArrowLeft: index - 1,
			ArrowUp: index - 1,
			ArrowRight: index + 1,
			ArrowDown: index + 1,
			Home: 0,
			End: ids.length - 1
		};
		const target = targets[event.key];
		if (target === undefined || target < 0 || target >= ids.length || target === index) return;
		event.preventDefault();
		const movingId = ids[index];
		if (!movingId) return;
		const next = movedTo(ids, index, target);
		announce(movingId, next);
		onreorder(next);
	}

	function holdTouchScroll(element: HTMLElement) {
		const stopScroll = (event: TouchEvent) => {
			if (liftedId) event.preventDefault();
		};
		element.addEventListener('touchmove', stopScroll, { passive: false });
		return () => {
			element.removeEventListener('touchmove', stopScroll);
		};
	}

	let dragging = $state(false);
	let loaded = $state<string[]>([]);

	function markLoaded(url: string) {
		if (!loaded.includes(url)) loaded = [...loaded, url];
	}

	function watchCached(url: string) {
		return (img: HTMLImageElement) => {
			if (img.complete && img.naturalWidth > 0) markLoaded(url);
		};
	}

	const full = $derived(photos.length >= MAX_PHOTOS);
	const closed = $derived(pending > 0 || full);

	function pick(event: Event & { currentTarget: HTMLInputElement }) {
		const files = [...(event.currentTarget.files ?? [])];
		event.currentTarget.value = '';
		onadd(files);
	}

	function hover(event: DragEvent) {
		event.preventDefault();
		dragging = !closed;
	}

	function leave() {
		dragging = false;
	}

	function drop(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		if (!closed) onadd([...(event.dataTransfer?.files ?? [])]);
	}
</script>

<svelte:window onpointermove={move} onpointerup={release} onpointercancel={release} />

<ul
	class="grid"
	class:empty={!photos.length && !pending}
	class:sorting={!!liftedId}
	bind:this={gridElement}
	{@attach holdTouchScroll}
>
	{#each shown as photo, index (photo.id)}
		<li
			class="photo"
			class:ready={loaded.includes(photo.url)}
			class:sortable
			class:lifted={photo.id === liftedId}
			style:translate={photo.id === liftedId ? `${lift.x}px ${lift.y}px` : undefined}
			data-photo-id={photo.id}
			animate:flip={{ duration: photo.id === liftedId ? 0 : motionMs(220), easing: cubicOut }}
		>
			<div
				class="handle"
				role="button"
				tabindex={sortable ? 0 : -1}
				aria-disabled={!sortable}
				aria-roledescription="movable photo"
				aria-label={`Photo ${index + 1} of ${shown.length}${index === 0 ? ', the cover' : ''}. Drag or use the arrow keys to move it.`}
				onpointerdown={(event) => {
					press(event, photo.id);
				}}
				onkeydown={(event) => {
					nudge(event, index);
				}}
			>
				<div class="shimmer" aria-hidden="true"></div>
				<img
					src={photo.url}
					alt={photo.altText || `Listing photo ${index + 1}`}
					draggable="false"
					onload={() => {
						markLoaded(photo.url);
					}}
					{@attach watchCached(photo.url)}
				/>
				<span class="badge" class:cover={index === 0} aria-hidden="true">{photoBadge(index)}</span>
			</div>
			<button
				type="button"
				class="remove"
				aria-label={`Remove photo ${index + 1}`}
				onclick={() => {
					onremove(photo.id);
				}}
			>
				<Icon name="trash" size={18} />
			</button>
		</li>
	{/each}
	{#each { length: pending } as _, slot (slot)}
		<li class="photo pending" aria-hidden="true">
			<div class="shimmer"></div>
		</li>
	{/each}
	{#if !full}
		<li class="slot">
			<label
				class="drop"
				class:closed
				class:dragging
				ondragover={hover}
				ondragleave={leave}
				ondrop={drop}
			>
				<input type="file" multiple accept={PHOTO_ACCEPT} disabled={closed} onchange={pick} />
				{#if photos.length || pending}
					<span class="plus" aria-hidden="true">+</span>
				{:else}
					<HostIcon name="house" size={40} />
				{/if}
				<span>Add photos</span>
			</label>
		</li>
	{/if}
</ul>
<span class="sr-only" role="status">{announcement}</span>

<style>
	.grid {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.empty .slot,
	.photo:first-child {
		grid-column: 1 / -1;
	}
	.photo {
		position: relative;
		min-width: 0;
		overflow: hidden;
		border-radius: 18px;
		background: var(--bg-sunken);
	}
	img {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		opacity: 0;
	}
	.ready img {
		opacity: 1;
	}
	.shimmer {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			100deg,
			transparent 20%,
			color-mix(in srgb, var(--bg-ink) 4%, var(--bg-sunken)) 50%,
			transparent 80%
		);
		translate: -100% 0;
		pointer-events: none;
	}
	.ready .shimmer {
		display: none;
	}
	.pending {
		aspect-ratio: 4 / 3;
	}
	.photo:first-child img,
	.pending:first-child {
		aspect-ratio: 16 / 9;
	}
	.badge {
		position: absolute;
		top: 8px;
		left: 8px;
		display: grid;
		place-items: center;
		min-width: 26px;
		height: 26px;
		box-sizing: border-box;
		padding: 0 9px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ground);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		font-weight: 500;
		white-space: nowrap;
	}
	.badge.cover {
		padding: 0 10px;
	}
	.photo.sortable {
		cursor: grab;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}
	.handle {
		display: block;
		outline: none;
	}
	.photo:has(.handle:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.sorting,
	.sorting .photo {
		cursor: grabbing;
	}
	.photo.lifted {
		z-index: 2;
		box-shadow: var(--bg-shadow-floating);
		scale: 1.04;
		rotate: -1.5deg;
	}
	.sorting .photo:not(.lifted) {
		opacity: 0.85;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.remove {
		position: absolute;
		right: 8px;
		bottom: 8px;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		backdrop-filter: blur(18px) saturate(1.4);
		-webkit-backdrop-filter: blur(18px) saturate(1.4);
		box-shadow: inset 0 0 0 1px var(--bg-glass-edge);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.remove::before {
		content: '';
		position: absolute;
		inset: -4px;
	}
	.remove:hover {
		color: var(--bg-error);
	}
	.remove:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.drop {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		box-sizing: border-box;
		height: 100%;
		min-height: 120px;
		padding: 16px;
		border: 1.5px dashed var(--bg-ink-3);
		border-radius: 18px;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-align: center;
		cursor: pointer;
	}
	.empty .drop {
		min-height: 240px;
	}
	.drop.closed {
		cursor: default;
		opacity: 0.5;
	}
	.drop.dragging {
		border-color: var(--bg-accent);
		background: var(--bg-card);
	}
	.drop:has(input:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.plus {
		font-size: 28px;
		line-height: 1;
	}
	@media (min-width: 721px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.drop {
			transition: scale var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.drop.dragging {
			scale: 1.03;
		}
		.shimmer {
			animation: skeleton-shimmer var(--motion-shimmer, 1800ms) ease-in-out infinite;
		}
		.ready img {
			animation: photo-develop 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
		}
		.remove {
			transition:
				scale var(--bg-hover-time) var(--bg-hover-ease),
				color var(--bg-hover-time) var(--bg-hover-ease);
		}
		.remove:hover {
			scale: 1.08;
		}
		.remove:active {
			scale: 0.92;
		}
		.photo.lifted {
			transition:
				scale 180ms cubic-bezier(0.22, 1, 0.36, 1),
				rotate 180ms cubic-bezier(0.22, 1, 0.36, 1),
				box-shadow 180ms ease-out;
		}
		.photo {
			animation: photo-land var(--spring-bouncy-time) var(--spring-bouncy) backwards;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		img {
			transition: opacity 250ms ease-out;
		}
	}
	@keyframes skeleton-shimmer {
		from {
			translate: -100% 0;
		}
		to {
			translate: 100% 0;
		}
	}
	@keyframes photo-develop {
		from {
			opacity: 0;
			filter: blur(14px) saturate(1.4) brightness(1.08);
			scale: 1.06;
		}
		60% {
			opacity: 1;
		}
		to {
			opacity: 1;
			filter: none;
			scale: 1;
		}
	}
	@keyframes photo-land {
		from {
			opacity: 0;
			scale: 0.85;
		}
	}
</style>
