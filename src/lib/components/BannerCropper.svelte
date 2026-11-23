<script lang="ts">
	import { Banner as Notice, Button } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';

	interface Props {
		open: boolean;
		hasBanner?: boolean;
		onsave: (image: Blob) => Promise<void>;
		onremove?: () => Promise<void>;
	}

	const ASPECT = 4.4;
	const OUTPUT_WIDTH = 1600;
	const MAX_ZOOM = 3;
	const MAX_BYTES = 15 * 1024 * 1024;
	const JPEG_QUALITY = 0.86;

	let { open = $bindable(false), hasBanner = false, onsave, onremove }: Props = $props();

	let input = $state<HTMLInputElement>();
	let frame = $state<HTMLDivElement>();
	let image = $state<HTMLImageElement>();
	let source = $state('');
	let naturalWidth = $state(0);
	let naturalHeight = $state(0);
	let frameWidth = $state(0);
	let zoom = $state(1);
	let offsetX = $state(0);
	let offsetY = $state(0);
	let dragging = $state(false);
	let over = $state(false);
	let error = $state('');
	let saving = $state(false);
	let startX = 0;
	let startY = 0;
	let startOffsetX = 0;
	let startOffsetY = 0;

	const frameHeight = $derived(frameWidth / ASPECT);
	const coverScale = $derived(
		naturalWidth > 0 ? Math.max(frameWidth / naturalWidth, frameHeight / naturalHeight) : 1
	);
	const scale = $derived(coverScale * zoom);
	const shownWidth = $derived(naturalWidth * scale);
	const shownHeight = $derived(naturalHeight * scale);

	function clamp(value: number, min: number, max: number): number {
		return Math.min(max, Math.max(min, value));
	}

	function clampOffsets() {
		offsetX = clamp(offsetX, frameWidth - shownWidth, 0);
		offsetY = clamp(offsetY, frameHeight - shownHeight, 0);
	}

	function reset() {
		if (source) URL.revokeObjectURL(source);
		source = '';
		naturalWidth = 0;
		naturalHeight = 0;
		zoom = 1;
		offsetX = 0;
		offsetY = 0;
		error = '';
		saving = false;
		over = false;
	}

	$effect(() => {
		if (!open) reset();
	});

	$effect(() => {
		if (!frame) return;
		const observer = new ResizeObserver(([entry]) => {
			if (entry) frameWidth = entry.contentRect.width;
		});
		observer.observe(frame);
		return () => {
			observer.disconnect();
		};
	});

	function take(file: File | undefined) {
		if (!file) return;
		error = '';
		if (!file.type.startsWith('image/')) {
			error = 'Pick a photo file, like a JPG or PNG.';
			return;
		}
		if (file.size > MAX_BYTES) {
			error = 'That photo is too big. Pick one under 15 MB.';
			return;
		}
		if (source) URL.revokeObjectURL(source);
		source = URL.createObjectURL(file);
		zoom = 1;
		offsetX = 0;
		offsetY = 0;
	}

	function handleLoad() {
		if (!image || !frame) return;
		frameWidth = frame.clientWidth;
		naturalWidth = image.naturalWidth;
		naturalHeight = image.naturalHeight;
		offsetX = (frameWidth - naturalWidth * coverScale) / 2;
		offsetY = (frameHeight - naturalHeight * coverScale) / 2;
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		over = false;
		take(event.dataTransfer?.files[0]);
	}

	function handlePick(event: Event & { currentTarget: HTMLInputElement }) {
		const target = event.currentTarget;
		take(target.files?.[0]);
		target.value = '';
	}

	function handleZoom(event: Event & { currentTarget: HTMLInputElement }) {
		const centerX = (frameWidth / 2 - offsetX) / scale;
		const centerY = (frameHeight / 2 - offsetY) / scale;
		zoom = Number(event.currentTarget.value);
		offsetX = frameWidth / 2 - centerX * scale;
		offsetY = frameHeight / 2 - centerY * scale;
		clampOffsets();
	}

	function down(event: PointerEvent) {
		if (!source) return;
		dragging = true;
		startX = event.clientX;
		startY = event.clientY;
		startOffsetX = offsetX;
		startOffsetY = offsetY;
		frame?.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent) {
		if (!dragging) return;
		offsetX = startOffsetX + event.clientX - startX;
		offsetY = startOffsetY + event.clientY - startY;
		clampOffsets();
	}

	function up() {
		dragging = false;
	}

	function nudge(event: KeyboardEvent) {
		const step = 12;
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [step, 0],
			ArrowRight: [-step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step]
		};
		const delta = moves[event.key];
		if (!delta) return;
		event.preventDefault();
		offsetX += delta[0];
		offsetY += delta[1];
		clampOffsets();
	}

	function toBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
		return new Promise((resolve) => {
			canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
		});
	}

	function failureMessage(failure: unknown, fallback: string): string {
		return failure instanceof Error && failure.message ? failure.message : fallback;
	}

	async function save() {
		if (!image || saving) return;
		saving = true;
		error = '';
		const canvas = document.createElement('canvas');
		canvas.width = OUTPUT_WIDTH;
		canvas.height = Math.round(OUTPUT_WIDTH / ASPECT);
		const context = canvas.getContext('2d');
		if (!context) {
			error = 'We could not prepare that photo. Try another.';
			saving = false;
			return;
		}
		context.drawImage(
			image,
			-offsetX / scale,
			-offsetY / scale,
			frameWidth / scale,
			frameHeight / scale,
			0,
			0,
			canvas.width,
			canvas.height
		);
		const blob = await toBlob(canvas);
		if (!blob) {
			error = 'We could not prepare that photo. Try another.';
			saving = false;
			return;
		}
		try {
			await onsave(blob);
			open = false;
		} catch (failure) {
			error = failureMessage(failure, 'We could not save that banner. Try again.');
		} finally {
			saving = false;
		}
	}

	async function remove() {
		saving = true;
		error = '';
		try {
			await onremove?.();
			open = false;
		} catch (failure) {
			error = failureMessage(failure, 'We could not remove that banner. Try again.');
		} finally {
			saving = false;
		}
	}
</script>

<Modal bind:open title="Change your banner" narrow>
	<div class="body">
		{#if !source}
			<div
				class="drop"
				class:over
				role="presentation"
				ondragover={(event) => {
					event.preventDefault();
					over = true;
				}}
				ondragleave={() => {
					over = false;
				}}
				ondrop={handleDrop}
			>
				<Icon name="share" size={28} />
				<p class="lead">Drag a photo here</p>
				<p class="sub">or</p>
				<Button variant="secondary" size="md" onclick={() => input?.click()}>Choose a photo</Button>
			</div>
		{/if}

		{#if source}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<div
				bind:this={frame}
				class="frame"
				class:dragging
				role="application"
				aria-label="Crop window. Drag or use the arrow keys to move the photo."
				tabindex={0}
				style:aspect-ratio={ASPECT}
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={up}
				onkeydown={nudge}
			>
				<img
					bind:this={image}
					src={source}
					alt=""
					draggable="false"
					onload={handleLoad}
					style:width="{shownWidth}px"
					style:height="{shownHeight}px"
					style:transform="translate({offsetX}px, {offsetY}px)"
				/>
				<span class="grid" aria-hidden="true"></span>
			</div>
		{/if}

		{#if source}
			<label class="zoom">
				<span>Zoom</span>
				<input
					type="range"
					min="1"
					max={MAX_ZOOM}
					step="0.01"
					value={zoom}
					oninput={handleZoom}
					aria-label="Zoom"
				/>
			</label>
		{/if}

		{#if error}<Notice tone="error">{error}</Notice>{/if}

		<input
			bind:this={input}
			class="file"
			type="file"
			accept="image/*"
			tabindex="-1"
			aria-hidden="true"
			onchange={handlePick}
		/>

		<div class="actions">
			{#if source}
				<Button variant="secondary" size="md" onclick={() => input?.click()}>Choose another</Button>
				<Button size="md" loading={saving} onclick={save}>Save banner</Button>
			{:else if hasBanner}
				<Button variant="secondary" size="md" loading={saving} onclick={remove}>
					Remove banner
				</Button>
			{/if}
		</div>
	</div>
</Modal>

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 20px;
	}
	.drop {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		padding: 32px 16px;
		border: 2px dashed var(--bg-secondary-border);
		border-radius: 24px;
		color: var(--bg-ink-2);
		text-align: center;
		transition:
			border-color var(--bg-hover-time) var(--bg-hover-ease),
			background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.drop.over {
		border-color: var(--bg-accent);
		background: color-mix(in srgb, var(--bg-accent) 8%, transparent);
	}
	.lead {
		margin: 8px 0 0;
		color: var(--bg-ink);
		font-size: 17px;
		font-weight: 500;
	}
	.sub {
		margin: 0 0 8px;
		font-size: 14px;
	}
	.frame {
		position: relative;
		width: 100%;
		overflow: hidden;
		border-radius: 20px;
		background: var(--bg-sunken);
		cursor: grab;
		touch-action: none;
		user-select: none;
	}
	.frame.dragging {
		cursor: grabbing;
	}
	.frame:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	img {
		position: absolute;
		top: 0;
		left: 0;
		max-width: none;
		pointer-events: none;
	}
	.grid {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		pointer-events: none;
		box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.85);
		background: linear-gradient(
			to right,
			transparent 33.2%,
			rgba(255, 255, 255, 0.35) 33.3% 33.6%,
			transparent 33.7% 66.2%,
			rgba(255, 255, 255, 0.35) 66.3% 66.6%,
			transparent 66.7%
		);
	}
	.zoom {
		display: flex;
		align-items: center;
		gap: 12px;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.zoom input {
		flex: 1 1 auto;
		accent-color: var(--bg-accent);
	}
	.file {
		display: none;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}
</style>
