<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import AirbnbLogo from '#lib/components/AirbnbLogo.svelte';
	import { drawOtter } from '#lib/otter/otterRig.js';
	import { sceneAt, shouldStart } from '#lib/otter/scene.ts';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';
	import { formatUsd } from '#lib/stays/stayPricing.ts';

	interface Props {
		charge: number;
		airbnbTotal: number;
		extra: number;
		href: string;
	}

	let { charge, airbnbTotal, extra, href }: Props = $props();

	const PHONE_QUERY = '(max-width: 720px)';
	const OTTER_MAX = 190;
	const OTTER_SHARE = 0.54;

	let phase = $state<'idle' | 'waiting' | 'playing'>('idle');
	let drag = $state(0);

	function pinnedInPlace(node: HTMLElement): boolean {
		for (let element = node.parentElement; element; element = element.parentElement) {
			const style = getComputedStyle(element);
			if (style.position !== 'sticky') continue;
			const stuckAt = Number.parseFloat(style.top);
			return window.scrollY > 0 && element.getBoundingClientRect().top <= stuckAt + 1;
		}
		return false;
	}

	function otterShow(canvas: HTMLCanvasElement) {
		const stage = canvas.parentElement;
		const context = canvas.getContext('2d');
		if (!stage || !context || prefersReducedMotion()) return;
		phase = 'waiting';
		let frame = 0;

		const stop = () => {
			window.removeEventListener('scroll', check);
			window.removeEventListener('resize', check);
		};

		const play = () => {
			phase = 'playing';
			const width = stage.clientWidth;
			const size = Math.min(OTTER_MAX, width * OTTER_SHARE);
			canvas.style.width = `${size}px`;
			canvas.width = canvas.height = Math.round(size * window.devicePixelRatio);
			let started: number | undefined;
			const tick = (now: number) => {
				started ??= now;
				const scene = sceneAt(now - started);
				drag = scene.drag;
				if (scene.done) {
					phase = 'idle';
					return;
				}
				canvas.style.transform = `translateX(${scene.at * width - size / 2}px)`;
				drawOtter(context, scene.move, scene.cycle);
				frame = requestAnimationFrame(tick);
			};
			frame = requestAnimationFrame(tick);
		};

		const check = () => {
			const box = stage.getBoundingClientRect();
			if (!box.width) return;
			const ready = shouldStart({
				top: box.top,
				bottom: box.bottom,
				viewportHeight: window.innerHeight,
				phone: window.matchMedia(PHONE_QUERY).matches,
				pinned: pinnedInPlace(stage)
			});
			if (!ready) return;
			stop();
			play();
		};

		window.addEventListener('scroll', check, { passive: true });
		window.addEventListener('resize', check);
		frame = requestAnimationFrame(check);

		return () => {
			stop();
			cancelAnimationFrame(frame);
		};
	}
</script>

<div class="stage">
	<div class="compare" aria-label="Price compared with Airbnb">
		<p class="compare-head">
			You'll save <strong>{formatUsd(extra)}</strong> by booking with BetterGuests
		</p>
		<div
			class="compare-body"
			class:staged={phase !== 'idle'}
			style:--drag={phase === 'idle' ? 1 : drag}
		>
			<div class="compare-col ours">
				<Logo linked={false} size={18} />
				<span class="compare-price">{formatUsd(charge)}</span>
				<span class="compare-pill best">Best price</span>
			</div>
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				class="compare-col compare-link theirs"
				{href}
				target="_blank"
				rel="noopener noreferrer"
				aria-label="View this stay on Airbnb, {formatUsd(airbnbTotal)}"
			>
				<AirbnbLogo size={22} />
				<span class="compare-price">{formatUsd(airbnbTotal)}</span>
				<span class="compare-pill more">{formatUsd(extra)} more</span>
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</div>
	</div>
	<canvas class="otter" class:playing={phase === 'playing'} aria-hidden="true" {@attach otterShow}
	></canvas>
</div>

<style>
	.stage {
		position: relative;
		clip-path: inset(-200px 0 -40px 0);
	}
	.compare {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
	}
	.compare-head {
		margin: 0;
		padding: 12px 16px;
		background: color-mix(in srgb, var(--bg-accent) 16%, var(--bg-card));
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.3;
		text-align: center;
	}
	.compare-head strong {
		color: inherit;
	}
	.compare-body {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		height: fit-content;
	}
	.compare-col {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		height: 100%;
		box-sizing: border-box;
		min-width: 0;
		padding: 16px 8px;
		container-type: inline-size;
	}
	.compare-col + .compare-col {
		border-left: 1px solid var(--bg-hairline);
	}
	.ours :global(.brand) {
		gap: 6px;
		max-width: 100%;
	}
	.ours :global(.brand .wordmark) {
		font-size: min(18px, 11.5cqi);
		white-space: nowrap;
	}
	.staged .ours {
		position: relative;
		z-index: 1;
		background: var(--bg-card);
		box-shadow: 0 0 0 1px var(--bg-hairline);
		transform: translateX(calc((1 - var(--drag)) * 50%));
		opacity: min(1, calc(var(--drag) * 5));
	}
	.staged .theirs {
		border-left-color: transparent;
		transform: translateX(calc((1 - min(1, var(--drag) * 4)) * -50%));
	}
	.compare-link {
		color: inherit;
		text-decoration: none;
	}
	.compare-link:hover {
		background: color-mix(in srgb, var(--bg-ink) 5%, transparent);
	}
	.compare-link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.compare-price {
		font-size: 22px;
		line-height: 1;
	}
	.compare-pill {
		padding: 4px 14px;
		border-radius: 999px;
		font-size: 14px;
		font-weight: 500;
		white-space: nowrap;
	}
	.compare-pill.best {
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
	}
	.compare-pill.more {
		background: color-mix(in srgb, #dc2626 14%, var(--bg-card));
		color: #dc2626;
	}
	.otter {
		position: absolute;
		z-index: 2;
		bottom: 0;
		left: 0;
		aspect-ratio: 1;
		translate: 0 8%;
		visibility: hidden;
		pointer-events: none;
	}
	.otter.playing {
		visibility: visible;
	}
</style>
