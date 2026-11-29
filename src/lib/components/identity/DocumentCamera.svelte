<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '#lib/brand/index.ts';
	import type { Side } from '#lib/identity/types.ts';
	import { SIDE_PROMPTS } from '#lib/identity/flow.ts';

	interface Props {
		side: Side;
		busy?: boolean;
		onphoto: (photo: Blob) => void;
	}

	let { side, busy = false, onphoto }: Props = $props();

	// Card IDs are 85.6 × 54 mm; a passport data page is about 125 × 88 mm.
	const ASPECT = $derived(side === 'passport' ? 125 / 88 : 85.6 / 54);
	// About 1 MB: sharp enough for the barcode and a reviewer, and small
	// enough to upload within the API's 15-second read limit on a weak connection.
	const MAX_SIDE = 2400;
	const JPEG_QUALITY = 0.85;

	let video = $state<HTMLVideoElement | null>(null);
	let fileInput = $state<HTMLInputElement | null>(null);
	let stream: MediaStream | null = null;
	let cameraOn = $state(false);
	let cameraProblem = $state('');
	const prompt = $derived(SIDE_PROMPTS[side]);

	function releaseCamera() {
		stream?.getTracks().forEach((track) => {
			track.stop();
		});
		stream = null;
		cameraOn = false;
		if (video) video.srcObject = null;
	}

	onDestroy(releaseCamera);

	// The camera starts only when the person taps, never in the background.
	async function openCamera() {
		cameraProblem = '';
		if (!('mediaDevices' in navigator)) {
			cameraProblem = 'This browser can’t open the camera. Choose a photo instead.';
			return;
		}
		try {
			stream = await navigator.mediaDevices.getUserMedia({
				video: {
					facingMode: { ideal: 'environment' },
					width: { ideal: 1920 },
					height: { ideal: 1080 }
				},
				audio: false
			});
			cameraOn = true;
			if (video) {
				video.srcObject = stream;
				await video.play();
			}
		} catch {
			releaseCamera();
			cameraProblem =
				'We couldn’t use the camera. You can allow it in your browser settings, or choose a photo instead.';
		}
	}

	function toJpeg(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
		const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(width * scale);
		canvas.height = Math.round(height * scale);
		const context = canvas.getContext('2d');
		if (!context) return Promise.reject(new Error('no canvas'));
		context.drawImage(source, 0, 0, canvas.width, canvas.height);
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

	async function capture() {
		if (!video || !cameraOn) return;
		if (video.videoWidth === 0 || video.videoHeight === 0) {
			cameraProblem = 'The camera is still starting. Try again in a moment.';
			return;
		}
		try {
			const photo = await toJpeg(video, video.videoWidth, video.videoHeight);
			releaseCamera();
			onphoto(photo);
		} catch {
			cameraProblem = 'We couldn’t take that photo. Try again, or choose a photo instead.';
		}
	}

	// Photos chosen from the library are redrawn as JPEG on the device, which
	// also drops their location and camera metadata before upload.
	async function chosen(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		(event.currentTarget as HTMLInputElement).value = '';
		if (!file) return;
		try {
			const bitmap = await createImageBitmap(file);
			const photo = await toJpeg(bitmap, bitmap.width, bitmap.height);
			bitmap.close();
			onphoto(photo);
		} catch {
			cameraProblem = 'We couldn’t open that file. Choose a JPEG or PNG photo.';
		}
	}
</script>

<section class="capture" aria-labelledby="capture-title">
	<h2 id="capture-title" class="title">{prompt.title}</h2>
	<p class="hint">{prompt.hint}</p>

	<div class="viewport" style:aspect-ratio={ASPECT}>
		<video bind:this={video} playsinline muted class:on={cameraOn} aria-hidden="true"></video>
		<div class="frame" aria-hidden="true"></div>
		{#if !cameraOn}
			<div class="placeholder">
				<Button variant="primary" onclick={openCamera} disabled={busy}>Open camera</Button>
			</div>
		{/if}
	</div>

	{#if cameraProblem}
		<p class="problem" role="alert">{cameraProblem}</p>
	{/if}

	<div class="actions">
		{#if cameraOn}
			<Button variant="accent" fullWidth onclick={capture} loading={busy}>Take photo</Button>
			<Button variant="ghost" fullWidth onclick={releaseCamera}>Turn camera off</Button>
		{/if}
		<Button variant="secondary" fullWidth disabled={busy} onclick={() => fileInput?.click()}>
			Choose a photo instead
		</Button>
		<input
			bind:this={fileInput}
			class="file"
			type="file"
			accept="image/jpeg,image/png,image/heic,image/heif"
			aria-label="Choose a photo of your {prompt.title.toLowerCase()}"
			onchange={chosen}
		/>
	</div>
</section>

<style>
	.capture {
		display: grid;
		gap: 12px;
	}
	.title {
		margin: 0;
		font-size: 1.25rem;
	}
	.hint {
		margin: 0;
		color: var(--bg-sand-ink);
	}
	.viewport {
		position: relative;
		width: 100%;
		overflow: hidden;
		border-radius: 16px;
		background: var(--bg-ink);
	}
	video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
	}
	video.on {
		opacity: 1;
	}
	.frame {
		position: absolute;
		inset: 8%;
		border: 3px solid var(--bg-on-primary);
		border-radius: 12px;
		box-shadow: 0 0 0 999px rgba(0, 0, 0, 0.35);
	}
	.placeholder {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
	}
	.problem {
		margin: 0;
		color: var(--bg-error);
	}
	.actions {
		display: grid;
		gap: 8px;
	}
	.file {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
		pointer-events: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		video {
			transition: opacity 200ms ease;
		}
	}
</style>
