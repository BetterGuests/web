<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Button } from '#lib/brand/index.ts';
	import TaskGhost from '#lib/components/TaskGhost.svelte';
	import { canPreviewPhoto, photoProblem } from '#lib/cashback/photos.ts';

	interface Props {
		taskKey: string;
		title: string;
		hint: string;
		sending: boolean;
		error: string;
		onuse: (file: File) => void;
		onskip: () => void;
	}

	type Mode = 'starting' | 'live' | 'picker';

	const JPEG_QUALITY = 0.86;
	const FRAME_RATIO = 3 / 4;

	let { taskKey, title, hint, sending, error, onuse, onskip }: Props = $props();

	let mode = $state<Mode>('starting');
	let video = $state<HTMLVideoElement>();
	let picker = $state<HTMLInputElement>();
	let stream: MediaStream | null = null;
	let draft = $state<{ file: File; url: string } | null>(null);
	let problem = $state('');

	const shownError = $derived(problem.length ? problem : error);

	function stopStream() {
		stream?.getTracks().forEach((track) => {
			track.stop();
		});
		stream = null;
	}

	async function startCamera() {
		if (!('mediaDevices' in navigator)) {
			mode = 'picker';
			return;
		}
		try {
			stream = await navigator.mediaDevices.getUserMedia({
				video: { facingMode: { ideal: 'environment' } },
				audio: false
			});
			mode = 'live';
		} catch {
			mode = 'picker';
		}
	}

	$effect(() => {
		if (mode === 'live' && video && stream && video.srcObject !== stream) {
			video.srcObject = stream;
			void video.play().catch(() => undefined);
		}
	});

	let draftTask = '';

	$effect(() => {
		if (taskKey === draftTask) return;
		draftTask = taskKey;
		untrack(() => {
			clearDraft();
			problem = '';
		});
	});

	function clearDraft() {
		if (draft?.url) URL.revokeObjectURL(draft.url);
		draft = null;
	}

	function keep(file: File) {
		clearDraft();
		const issue = photoProblem(file);
		if (issue) {
			problem = issue;
			return;
		}
		problem = '';
		draft = { file, url: canPreviewPhoto(file) ? URL.createObjectURL(file) : '' };
	}

	function capture() {
		if (!video?.videoWidth) return;
		const { videoWidth: width, videoHeight: height } = video;
		const cropWidth = Math.min(width, height * FRAME_RATIO);
		const cropHeight = cropWidth / FRAME_RATIO;
		const canvas = document.createElement('canvas');
		canvas.width = cropWidth;
		canvas.height = cropHeight;
		canvas
			.getContext('2d')
			?.drawImage(
				video,
				(width - cropWidth) / 2,
				(height - cropHeight) / 2,
				cropWidth,
				cropHeight,
				0,
				0,
				cropWidth,
				cropHeight
			);
		canvas.toBlob(
			(blob) => {
				if (blob) keep(new File([blob], `${taskKey}.jpg`, { type: 'image/jpeg' }));
			},
			'image/jpeg',
			JPEG_QUALITY
		);
	}

	function onPicked(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		if (file) keep(file);
	}

	function use() {
		if (draft) onuse(draft.file);
	}

	onMount(() => {
		void startCamera();
		return () => {
			stopStream();
			clearDraft();
		};
	});
</script>

<div class="camera">
	<div class="frame" class:busy={sending}>
		{#if draft}
			{#if draft.url}
				<img src={draft.url} alt="Your photo for {title.toLowerCase()}" />
			{:else}
				<span class="chosen">Photo ready</span>
			{/if}
		{:else}
			{#if mode === 'live'}
				<video bind:this={video} playsinline muted aria-label="Camera view"></video>
			{/if}
			<div class="overlay" class:over-video={mode === 'live'}>
				<TaskGhost {taskKey} tone={mode === 'live' ? 'light' : 'ink'} />
			</div>
			{#if mode === 'live'}
				<p class="align">Line it up with the outline</p>
			{/if}
		{/if}
	</div>

	<div class="words">
		<h2 class="title">{title}</h2>
		<p class="hint">{hint}</p>
		{#if shownError}<p class="error" role="alert">{shownError}</p>{/if}
	</div>

	<div class="controls">
		{#if draft}
			<Button fullWidth loading={sending} onclick={use}>Use this photo</Button>
			<Button variant="ghost" size="sm" disabled={sending} onclick={clearDraft}>Retake</Button>
		{:else if mode === 'live'}
			<button type="button" class="shutter" aria-label="Take photo" onclick={capture}
				><span></span></button
			>
			<Button variant="ghost" size="sm" onclick={onskip}>Skip this one</Button>
		{:else}
			<Button fullWidth disabled={mode === 'starting'} onclick={() => picker?.click()}>
				Open camera
			</Button>
			<Button variant="ghost" size="sm" onclick={onskip}>Skip this one</Button>
		{/if}
	</div>
</div>

<input
	bind:this={picker}
	class="sr-only"
	type="file"
	accept="image/jpeg,image/png,image/webp,image/heic"
	capture="environment"
	tabindex="-1"
	aria-hidden="true"
	onchange={onPicked}
/>

<style>
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
	.camera {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.frame {
		position: relative;
		display: grid;
		place-items: center;
		width: min(100%, 37.5dvh);
		aspect-ratio: 3 / 4;
		margin-inline: auto;
		overflow: hidden;
		border-radius: var(--bg-radius-photo, 22px);
		background: var(--bg-sand);
	}
	.frame.busy {
		opacity: 0.7;
	}
	video,
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	video {
		background: #15120f;
	}
	.overlay {
		position: absolute;
		inset: 8%;
		pointer-events: none;
	}
	.overlay:not(.over-video) {
		opacity: 0.75;
	}
	.align {
		position: absolute;
		bottom: 12px;
		left: 50%;
		margin: 0;
		padding: 6px 12px;
		border-radius: var(--bg-radius-pill);
		background: rgba(21, 18, 15, 0.55);
		color: #fff;
		font-size: 13px;
		white-space: nowrap;
		transform: translateX(-50%);
	}
	.chosen {
		color: var(--bg-sand-ink);
		font-size: 15px;
	}
	.words {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.title {
		margin: 0;
		font-size: 24px;
		font-weight: 500;
		letter-spacing: -0.03em;
	}
	.hint {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
	}
	.shutter {
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		padding: 0;
		border: 4px solid var(--bg-ink);
		border-radius: 50%;
		background: transparent;
		cursor: pointer;
	}
	.shutter span {
		width: 54px;
		height: 54px;
		border-radius: 50%;
		background: var(--bg-ink);
		transition: transform var(--bg-hover-time) var(--bg-hover-ease);
	}
	.shutter:active span {
		transform: scale(0.9);
	}
	.shutter:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
</style>
