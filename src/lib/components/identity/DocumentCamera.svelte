<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import CloseButton from '#lib/brand/components/CloseButton.svelte';
	import { onDestroy, onMount } from 'svelte';
	import { Button } from '#lib/brand/index.ts';
	import type { Side } from '#lib/identity/types.ts';
	import { SIDE_PROMPTS, photoTips } from '#lib/identity/flow.ts';
	import {
		SAMPLE_EVERY_MS,
		SAMPLE_MARGIN,
		SAMPLE_WIDTH,
		SETTLE_MS,
		captureHint,
		framesNeeded,
		lumaFrame,
		photoProblems,
		sighting,
		steadyCount,
		type Frame,
		type Sighting,
		type Subject
	} from '#lib/identity/autoCapture.ts';
	import {
		aspectFor,
		cropRect,
		guideRect,
		largeEnough,
		sourceRect,
		type Rect
	} from '#lib/identity/framing.ts';

	interface Props {
		side: Side;
		immersive?: boolean;
		sending?: boolean;
		onsend: (photo: Blob) => Promise<string[]>;
		ondone: () => void;
		onclose?: () => void;
	}

	let {
		side,
		immersive = false,
		sending = $bindable(false),
		onsend,
		ondone,
		onclose
	}: Props = $props();

	type Phase = 'ready' | 'live' | 'review' | 'tips';

	const MAX_SIDE = 2400;
	const JPEG_QUALITY = 0.85;

	let phase = $state<Phase>('ready');
	let video = $state<HTMLVideoElement | null>(null);
	let fileInput = $state<HTMLInputElement | null>(null);
	let stageWidth = $state(0);
	let stageHeight = $state(0);
	let problem = $state('');
	let tips = $state<string[]>([]);
	let photo = $state.raw<Blob | null>(null);
	let preview = $state('');
	let fromCamera = false;
	let seen = $state<Sighting>('searching');
	let rejected = $state('');
	let steady = $state(0);
	let stream: MediaStream | null = null;
	let attempt = 0;
	let watching: ReturnType<typeof setTimeout> | undefined;

	const prompt = $derived(SIDE_PROMPTS[side]);
	const selfie = $derived(side === 'selfie');
	const stage = $derived({ width: stageWidth, height: stageHeight });
	const guide = $derived(guideRect(stage, aspectFor(side)));
	const subject = $derived<Subject>(selfie ? 'selfie' : 'card');
	const coach = $derived(rejected || captureHint(subject, seen, steady));

	function releaseCamera() {
		attempt += 1;
		clearTimeout(watching);
		seen = 'searching';
		steady = 0;
		rejected = '';
		stream?.getTracks().forEach((track) => {
			track.stop();
		});
		stream = null;
		if (video) video.srcObject = null;
	}

	function forgetPhoto() {
		if (preview) URL.revokeObjectURL(preview);
		preview = '';
		photo = null;
		tips = [];
	}

	function turnOff() {
		releaseCamera();
		phase = 'ready';
	}

	function pauseWhenHidden() {
		if (document.hidden && phase === 'live') turnOff();
	}

	onMount(() => {
		if (immersive) void openCamera();
	});

	onDestroy(() => {
		releaseCamera();
		forgetPhoto();
	});

	async function openCamera() {
		releaseCamera();
		forgetPhoto();
		problem = '';
		if (!('mediaDevices' in navigator)) {
			phase = 'ready';
			problem = 'This browser can’t open the camera. Choose a photo instead.';
			return;
		}
		const mine = attempt;
		phase = 'live';
		try {
			const opened = await navigator.mediaDevices.getUserMedia({
				video: {
					facingMode: { ideal: selfie ? 'user' : 'environment' },
					width: { ideal: selfie ? 1920 : 3840 },
					height: { ideal: selfie ? 1080 : 2160 }
				},
				audio: false
			});
			if (mine !== attempt) {
				opened.getTracks().forEach((track) => {
					track.stop();
				});
				return;
			}
			stream = opened;
			if (video) {
				video.srcObject = opened;
				await video.play();
				if (mine === attempt) watch(mine);
			}
		} catch {
			if (mine !== attempt) return;
			turnOff();
			problem =
				'We couldn’t use the camera. You can allow it in your browser settings, or choose a photo instead.';
		}
	}

	function draw(source: CanvasImageSource, area: Rect): HTMLCanvasElement | null {
		const scale = Math.min(1, MAX_SIDE / Math.max(area.width, area.height));
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(area.width * scale);
		canvas.height = Math.round(area.height * scale);
		const context = canvas.getContext('2d');
		if (!context) return null;
		context.drawImage(
			source,
			area.x,
			area.y,
			area.width,
			area.height,
			0,
			0,
			canvas.width,
			canvas.height
		);
		return canvas;
	}

	function encode(canvas: HTMLCanvasElement): Promise<Blob> {
		return new Promise((done, fail) => {
			canvas.toBlob(
				(blob) => {
					if (blob) done(blob);
					else fail(new Error('encode'));
				},
				'image/jpeg',
				JPEG_QUALITY
			);
		});
	}

	async function toJpeg(source: CanvasImageSource, area: Rect): Promise<Blob> {
		const canvas = draw(source, area);
		if (!canvas) throw new Error('no canvas');
		return encode(canvas);
	}

	function pixels(canvas: HTMLCanvasElement): Frame | null {
		const context = canvas.getContext('2d');
		if (!context) return null;
		const size = { width: canvas.width, height: canvas.height };
		return lumaFrame(context.getImageData(0, 0, size.width, size.height).data, size);
	}

	function watch(mine: number) {
		const sample = document.createElement('canvas');
		const context = sample.getContext('2d', { willReadFrequently: true });
		if (!context) return;
		// The preview is much bigger than the sample; smoothing averages the noise out.
		context.imageSmoothingQuality = 'high';
		let previous: Frame | null = null;

		function look() {
			if (mine !== attempt || !video || !context) return;
			const size = { width: video.videoWidth, height: video.videoHeight };
			const area = size.width > 0 ? sourceRect(size, stage, guide, SAMPLE_MARGIN) : null;
			if (area && area.width > 0) {
				sample.width = SAMPLE_WIDTH;
				sample.height = Math.round((SAMPLE_WIDTH * area.height) / area.width);
				context.drawImage(
					video,
					area.x,
					area.y,
					area.width,
					area.height,
					0,
					0,
					sample.width,
					sample.height
				);
				const next = pixels(sample);
				if (next) {
					seen = sighting(previous, next, subject);
					if (seen !== 'steady') rejected = '';
					steady = steadyCount(steady, seen);
					previous = next;
				}
				if (steady >= framesNeeded(subject)) {
					steady = 0;
					void captureWhenClear(mine);
				}
			}
			watching = setTimeout(look, SAMPLE_EVERY_MS);
		}

		watching = setTimeout(look, SETTLE_MS);
	}

	async function captureWhenClear(mine: number) {
		if (!video) return;
		const size = { width: video.videoWidth, height: video.videoHeight };
		const area = cropRect(size, stage, guide);
		if (!largeEnough(area)) return;
		const canvas = draw(video, area);
		const frame = canvas && pixels(canvas);
		if (!canvas || !frame) return;
		const found = photoProblems(frame);
		if (found.length > 0) {
			rejected = photoTips(found, side)[0] ?? '';
			return;
		}
		try {
			const taken = await encode(canvas);
			if (mine === attempt) review(taken, true);
		} catch {
			if (mine === attempt) {
				problem = 'We couldn’t take that photo. Try again, or choose a photo instead.';
			}
		}
	}

	function review(taken: Blob, camera: boolean) {
		releaseCamera();
		forgetPhoto();
		problem = '';
		fromCamera = camera;
		photo = taken;
		preview = URL.createObjectURL(taken);
		phase = 'review';
	}

	async function capture() {
		if (!video || !stream) return;
		problem = '';
		const size = { width: video.videoWidth, height: video.videoHeight };
		if (size.width === 0 || size.height === 0) {
			problem = 'The camera is still starting. Try again in a moment.';
			return;
		}
		const area = cropRect(size, stage, guide);
		if (!largeEnough(area)) {
			problem = 'This camera’s picture is too small. Choose a photo instead.';
			return;
		}
		try {
			review(await toJpeg(video, area), true);
		} catch {
			problem = 'We couldn’t take that photo. Try again, or choose a photo instead.';
		}
	}

	async function open(file: File) {
		try {
			const bitmap = await createImageBitmap(file);
			const area = { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
			const redrawn = await toJpeg(bitmap, area);
			bitmap.close();
			review(redrawn, false);
		} catch {
			problem = 'We couldn’t open that file. Choose a JPEG or PNG photo.';
		}
	}

	function chosen(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (file) void open(file);
	}

	function dropped(event: DragEvent) {
		event.preventDefault();
		const file = event.dataTransfer?.files[0];
		if (file && !sending) void open(file);
	}

	async function use() {
		if (!photo || sending) return;
		sending = true;
		problem = '';
		try {
			const found = await onsend(photo);
			if (found.length === 0) {
				ondone();
				return;
			}
			tips = found;
			phase = 'tips';
		} catch (error) {
			problem = error instanceof Error ? error.message : 'We couldn’t send that photo. Try again.';
		} finally {
			sending = false;
		}
	}

	function retake() {
		if (fromCamera) {
			void openCamera();
			return;
		}
		forgetPhoto();
		problem = '';
		phase = 'ready';
	}
</script>

<svelte:document onvisibilitychange={pauseWhenHidden} />

<section class="capture" class:immersive aria-labelledby="capture-title">
	<header class="head">
		{#if onclose}
			<CloseButton label="Close camera" onclick={onclose} />
		{/if}
		<div>
			<h2 id="capture-title">{prompt.title}</h2>
			<p class="hint">
				{phase !== 'review'
					? prompt.hint
					: selfie
						? 'Is your face clear and well lit?'
						: 'Is every detail sharp and easy to read?'}
			</p>
		</div>
	</header>

	<div
		class="stage"
		role="group"
		aria-label="Photo area"
		style:aspect-ratio={immersive ? undefined : '16 / 10'}
		bind:clientWidth={stageWidth}
		bind:clientHeight={stageHeight}
		ondragover={(event) => {
			event.preventDefault();
		}}
		ondrop={dropped}
	>
		<video
			bind:this={video}
			playsinline
			muted
			class:on={phase === 'live'}
			class:mirrored={selfie}
			aria-hidden="true"
		></video>
		{#if preview}
			<img src={preview} alt="Check before sending" />
		{:else}
			<div
				class="frame"
				class:oval={selfie}
				class:locked={phase === 'live' && seen === 'steady' && !rejected}
				style:left="{guide.x}px"
				style:top="{guide.y}px"
				style:width="{guide.width}px"
				style:height="{guide.height}px"
				aria-hidden="true"
			></div>
		{/if}
		{#if phase === 'ready' && !immersive}
			<p class="drop">Drag a photo here</p>
		{/if}
		<p class="coach" role="status">
			{#if phase === 'live'}<span>{coach}</span>{/if}
		</p>
	</div>

	<div class="controls">
		<ErrorToast message={problem} />
		{#each tips as tip (tip)}
			<p class="tip" role="status">{tip}</p>
		{/each}

		{#if phase === 'live'}
			<Button variant="accent" fullWidth onclick={capture}>Take photo</Button>
			{#if !immersive}
				<Button variant="ghost" fullWidth onclick={turnOff}>Turn camera off</Button>
			{/if}
		{:else if phase === 'review'}
			<Button variant="accent" fullWidth loading={sending} onclick={use}>Use this photo</Button>
			<Button variant="secondary" fullWidth disabled={sending} onclick={retake}>Retake</Button>
		{:else if phase === 'tips'}
			<Button variant="accent" fullWidth onclick={retake}>Retake</Button>
			<Button variant="secondary" fullWidth onclick={ondone}>Keep this photo</Button>
		{:else if immersive}
			<Button variant="accent" fullWidth onclick={openCamera}>Open camera</Button>
		{:else}
			<Button variant="accent" fullWidth onclick={() => fileInput?.click()}>Choose a photo</Button>
			<Button variant="secondary" fullWidth onclick={openCamera}>Use this computer’s camera</Button>
		{/if}
		{#if phase === 'live' || (phase === 'ready' && immersive)}
			<Button variant="ghost" fullWidth onclick={() => fileInput?.click()}>
				Choose a photo instead
			</Button>
		{/if}
		<input
			bind:this={fileInput}
			class="file"
			type="file"
			accept="image/jpeg,image/png,image/heic,image/heif"
			aria-label="Choose a photo: {prompt.title.toLowerCase()}"
			tabindex="-1"
			onchange={chosen}
		/>
	</div>
</section>

<style>
	.capture {
		display: grid;
		gap: 12px;
	}
	.immersive {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto minmax(0, 1fr) auto;
		grid-template-areas: 'head' 'stage' 'controls';
		box-sizing: border-box;
		height: 100%;
		padding: max(12px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
			max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
	}
	.immersive .head {
		grid-area: head;
	}
	.immersive .stage {
		grid-area: stage;
	}
	.immersive .controls {
		grid-area: controls;
		align-content: end;
	}
	.head {
		display: flex;
		align-items: flex-start;
		gap: 12px;
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 500;
		line-height: 1.3;
		letter-spacing: -0.03em;
	}
	.hint {
		margin: 4px 0 0;
		color: var(--bg-ink-2);
	}
	.stage {
		position: relative;
		width: 100%;
		min-height: 0;
		overflow: hidden;
		border-radius: 16px;
		background: #15120f;
	}
	video,
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	video {
		object-fit: cover;
		opacity: 0;
	}
	video.on {
		opacity: 1;
	}
	img {
		object-fit: contain;
	}
	.frame {
		position: absolute;
		box-sizing: border-box;
		border: 3px solid #fff;
		border-radius: 12px;
		box-shadow: 0 0 0 100vmax rgba(0, 0, 0, 0.4);
		pointer-events: none;
	}
	video.mirrored {
		transform: scaleX(-1);
	}
	.frame.oval {
		border-radius: 50%;
	}
	.frame.locked {
		border-color: var(--bg-accent);
	}
	.coach {
		position: absolute;
		inset: auto 12px 12px;
		display: flex;
		justify-content: center;
		margin: 0;
		pointer-events: none;
	}
	.coach span {
		padding: 8px 16px;
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.7);
		color: #fff;
		text-align: center;
	}
	.drop {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		margin: 0;
		color: #fff;
		pointer-events: none;
	}
	.controls {
		display: grid;
		gap: 8px;
	}
	.tip {
		margin: 0;
	}
	.file {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
		pointer-events: none;
	}
	@media (orientation: landscape) {
		.immersive {
			grid-template-columns: minmax(0, 1fr) minmax(200px, 280px);
			grid-template-rows: auto minmax(0, 1fr);
			grid-template-areas: 'stage head' 'stage controls';
			column-gap: 16px;
		}
		.immersive .controls {
			overflow-y: auto;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		video {
			transition: opacity 200ms ease;
		}
	}
</style>
