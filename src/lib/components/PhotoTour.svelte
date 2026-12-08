<script lang="ts">
	import { showDialog } from '#lib/ui/showDialog.ts';
	import { swipeDismiss } from '#lib/ui/swipeDismiss.ts';
	import CloseButton from '#lib/brand/components/CloseButton.svelte';
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { isWidePhoto } from '#lib/stays/photoLayout.ts';

	interface TourSection {
		id: string;
		title: string;
		photos: string[];
	}

	interface Props {
		sections: TourSection[];
		name: string;
		tourOpen?: boolean;
		viewerIndex?: number;
	}

	let {
		sections,
		name,
		tourOpen = $bindable(false),
		viewerIndex = $bindable(-1)
	}: Props = $props();

	const flat = $derived(
		sections.flatMap((section) =>
			section.photos.map((src) => ({ src, section: section.title, sectionId: section.id }))
		)
	);
	const offsets = $derived(
		sections.reduce<number[]>(
			(acc, section) => [...acc, (acc.at(-1) ?? 0) + section.photos.length],
			[0]
		)
	);

	let viewer = $state<HTMLDialogElement>();
	let track = $state<HTMLElement>();
	let current = $state(0);

	$effect(() => {
		if (!viewer) return;
		if (viewerIndex >= 0 && !viewer.open) {
			showDialog(viewer);
			current = viewerIndex;
			void tick().then(() => {
				if (track) track.scrollLeft = viewerIndex * track.clientWidth;
			});
		}
		if (viewerIndex < 0 && viewer.open) viewer.close();
	});

	function handleScroll() {
		if (!track) return;
		current = Math.round(track.scrollLeft / track.clientWidth);
	}

	function step(delta: number) {
		if (!track) return;
		const next = Math.min(flat.length - 1, Math.max(0, current + delta));
		track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
	}

	function handleKey(event: KeyboardEvent) {
		if (event.key === 'ArrowRight') step(1);
		if (event.key === 'ArrowLeft') step(-1);
	}

	function closeOnBackdrop(event: MouseEvent) {
		if (event.target instanceof Element && event.target.closest('img, button')) return;
		viewerIndex = -1;
	}

	function jump(id: string) {
		document.getElementById(`tour-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	function openViewer(sectionIndex: number, photoIndex: number) {
		viewerIndex = (offsets[sectionIndex] ?? 0) + photoIndex;
	}
</script>

<Modal bind:open={tourOpen} title="Photo tour" wide>
	<nav class="tiles" aria-label="Rooms">
		{#each sections as section (section.id)}
			<button
				class="tile"
				type="button"
				onclick={() => {
					jump(section.id);
				}}
			>
				<img src={section.photos[0]} alt="" loading="lazy" />
				<span class="tile-label">{section.title}</span>
				<span class="tile-count"
					>{section.photos.length} photo{section.photos.length === 1 ? '' : 's'}</span
				>
			</button>
		{/each}
	</nav>

	{#each sections as section, sectionIndex (section.id)}
		<section id="tour-{section.id}" class="section" aria-labelledby="tour-title-{section.id}">
			<h3 id="tour-title-{section.id}" class="serif">{section.title}</h3>
			<div class="grid">
				{#each section.photos as photo, photoIndex (photo)}
					<button
						class="photo"
						class:wide={isWidePhoto(photoIndex, section.photos.length)}
						type="button"
						aria-label="Open {section.title} photo {photoIndex + 1}"
						onclick={() => {
							openViewer(sectionIndex, photoIndex);
						}}
					>
						<img src={photo} alt="{name} {section.title} photo {photoIndex + 1}" loading="lazy" />
					</button>
				{/each}
			</div>
		</section>
	{/each}
</Modal>

<dialog
	bind:this={viewer}
	class="viewer"
	aria-label="{name} photos"
	onclose={() => (viewerIndex = -1)}
	onkeydown={handleKey}
	onclick={closeOnBackdrop}
	{@attach swipeDismiss({
		ondismiss: () => {
			viewerIndex = -1;
		}
	})}
>
	<header class="viewer-head">
		<CloseButton label="Close photo viewer" tone="onDark" onclick={() => (viewerIndex = -1)} />
		<span class="viewer-meta">
			<strong>{flat[current]?.section}</strong>
			<span>{current + 1} / {flat.length}</span>
		</span>
		<span class="vspacer"></span>
	</header>
	<div class="track" bind:this={track} onscroll={handleScroll}>
		{#each flat as item, index (`${item.src}${index}`)}
			<figure class="slide">
				<img
					src={item.src}
					alt="{name} {item.section}"
					loading={Math.abs(index - current) < 2 ? 'eager' : 'lazy'}
				/>
			</figure>
		{/each}
	</div>
	<button
		class="arrow prev"
		type="button"
		aria-label="Previous photo"
		disabled={current === 0}
		onclick={() => {
			step(-1);
		}}
	>
		<Icon name="back" size={22} />
	</button>
	<button
		class="arrow next"
		type="button"
		aria-label="Next photo"
		disabled={current === flat.length - 1}
		onclick={() => {
			step(1);
		}}
	>
		<Icon name="chevron" size={22} />
	</button>
</dialog>

<style>
	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		letter-spacing: -0.06em;
	}

	.tiles {
		display: flex;
		gap: 12px;
		margin-bottom: 32px;
		overflow-x: auto;
	}
	.tile {
		display: flex;
		flex: 0 0 100px;
		flex-direction: column;
		gap: 6px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		user-select: none;
	}
	.tile img {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		border-radius: var(--bg-radius-nested);
		corner-shape: var(--bg-corner);
		transition: transform var(--bg-card-time) var(--bg-card-ease);
	}
	.tile:hover img {
		transform: scale(1.03);
	}
	.tile:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.tile-label {
		overflow: hidden;
		font-size: 14px;
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.tile-count {
		color: var(--bg-ink-2);
		font-size: 12px;
	}

	.section {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 8px 0 32px;
		scroll-margin-top: 8px;
	}
	.section h3 {
		margin: 0;
		font-size: 28px;
		line-height: 1.1;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}
	.photo {
		display: block;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: var(--bg-radius-photo);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		cursor: pointer;
	}
	.photo.wide {
		grid-column: 1 / -1;
	}
	.photo img {
		display: block;
		width: 100%;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		transition: transform var(--bg-card-time) var(--bg-card-ease);
	}
	.photo:hover img {
		transform: scale(1.02);
	}
	.photo:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	.viewer {
		box-sizing: border-box;
		width: 100%;
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		overflow: hidden;
		border: 0;
		background: #0f0d0b;
		color: #faf8f3;
	}
	.viewer::backdrop {
		background: #0f0d0b;
	}
	.viewer[open] {
		display: flex;
		flex-direction: column;
	}
	.viewer-head {
		position: relative;
		z-index: 2;
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: space-between;
		padding: calc(12px + env(safe-area-inset-top)) 16px 12px;
	}
	.vspacer {
		width: 44px;
	}
	.viewer-meta {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		font-size: 14px;
		user-select: none;
	}
	.viewer-meta span {
		color: rgba(250, 248, 243, 0.7);
		font-size: 13px;
	}
	.arrow {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 1px solid rgba(255, 255, 255, 0.28);
		border-radius: var(--bg-radius-pill);
		background: rgba(255, 255, 255, 0.1);
		color: #faf8f3;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.arrow:hover:not(:disabled) {
		background: rgba(255, 255, 255, 0.2);
	}
	.arrow:focus-visible {
		outline: 2px solid #faf8f3;
		outline-offset: 2px;
	}
	.track {
		display: flex;
		flex: 1 1 auto;
		min-height: 0;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
	}
	.slide {
		display: flex;
		flex: 0 0 100%;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		margin: 0;
		padding: 0 0 calc(24px + env(safe-area-inset-bottom));
		scroll-snap-align: center;
		scroll-snap-stop: always;
	}
	.slide img {
		display: block;
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
		user-select: none;
	}
	.arrow {
		position: absolute;
		top: 50%;
		z-index: 2;
		display: none;
		transform: translateY(-50%);
	}
	.arrow:disabled {
		opacity: 0.25;
		cursor: default;
	}
	.prev {
		left: 24px;
	}
	.next {
		right: 24px;
	}
	@media (hover: hover) and (min-width: 721px) {
		.arrow {
			display: inline-flex;
		}
	}
</style>
