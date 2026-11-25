<script lang="ts">
	import { prefersReducedMotion } from '#lib/brand/index.ts';
	import { qrSvg } from '#lib/auth/qr.ts';
	import { SAND_PAD, startSandQr, type SandQr } from '#lib/components/sandQr.ts';

	interface Props {
		link: string;
		vanish?: boolean;
		onvanished?: () => void;
	}

	let { link, vanish = false, onvanished }: Props = $props();

	let markup = $state('');
	let failed = $state(false);
	let live = $state(false);
	let hostWidth = $state(0);
	let canvas = $state<HTMLCanvasElement | null>(null);
	let engine: SandQr | undefined;

	const staticSource = $derived(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`);
	const canvasStyle = `top: -${SAND_PAD.top}px; left: -${SAND_PAD.left}px; width: calc(100% + ${SAND_PAD.left + SAND_PAD.right}px); height: calc(100% + ${SAND_PAD.top + SAND_PAD.bottom}px);`;

	$effect(() => {
		const target = link;
		failed = false;
		qrSvg(target).then(
			(rendered) => {
				if (target === link) markup = rendered;
			},
			() => {
				failed = true;
			}
		);
	});

	$effect(() => {
		if (!canvas || !markup || hostWidth === 0 || prefersReducedMotion()) return;
		const accent = getComputedStyle(canvas).getPropertyValue('--bg-accent').trim();
		const handle = startSandQr({
			canvas,
			markup,
			size: hostWidth,
			accent,
			onReady: () => {
				live = true;
			},
			onVanished: () => {
				onvanished?.();
			}
		});
		engine = handle;
		return () => {
			handle.destroy();
			engine = undefined;
			live = false;
		};
	});

	$effect(() => {
		if (!vanish) return;
		if (engine) engine.vanish();
		else onvanished?.();
	});
</script>

<div
	class="qr"
	bind:clientWidth={hostWidth}
	role="img"
	aria-label="QR code. Scan it with your phone camera to continue."
>
	{#if failed}
		<p class="fail">We could not make the code. Use this computer instead.</p>
	{:else if markup}
		<div class="static" class:live>
			<img src={staticSource} alt="" />
		</div>
	{/if}
	<canvas bind:this={canvas} style={canvasStyle} aria-hidden="true"></canvas>
</div>

<style>
	.qr {
		position: relative;
		width: min(100%, 280px);
		aspect-ratio: 1;
		margin-inline: auto;
	}
	.static {
		width: 100%;
		height: 100%;
		overflow: hidden;
		border-radius: 22px;
		box-shadow: var(--bg-shadow-rest);
	}
	.static.live {
		opacity: 0;
	}
	.static img {
		display: block;
		width: 100%;
		height: 100%;
	}
	canvas {
		position: absolute;
		pointer-events: none;
	}
	.fail {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-align: center;
	}
</style>
