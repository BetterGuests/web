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
	const OTTER_SINK = 0.08;
	const OTTER_MARGIN = 0.26;
	const DUST = [-1, -0.7, -0.42, -0.18, 0.2, 0.45, 0.72, 1];

	let phase = $state<'idle' | 'waiting' | 'playing' | 'done'>('idle');
	let screen = $state(0);
	let pullAt = $state(0);
	let thud = $state(false);
	const staged = $derived(phase === 'waiting' || phase === 'playing');

	function pinnedInPlace(node: HTMLElement): boolean {
		for (let element = node.parentElement; element; element = element.parentElement) {
			const style = getComputedStyle(element);
			if (style.position !== 'sticky') continue;
			const stuckAt = Number.parseFloat(style.top);
			return window.scrollY > 0 && element.getBoundingClientRect().top <= stuckAt + 1;
		}
		return false;
	}

	function otterShow(stage: HTMLElement) {
		const body = stage.querySelector<HTMLElement>('.compare-body');
		const canvas = document.createElement('canvas');
		const context = canvas.getContext('2d');
		if (!body || !context || prefersReducedMotion()) return;
		canvas.setAttribute('aria-hidden', 'true');
		canvas.style.cssText = 'position:fixed;top:0;left:0;z-index:70;pointer-events:none';
		phase = 'waiting';
		let frame = 0;

		const stop = () => {
			window.removeEventListener('scroll', check);
			window.removeEventListener('resize', check);
		};

		const play = () => {
			phase = 'playing';
			const size = Math.min(OTTER_MAX, stage.clientWidth * OTTER_SHARE);
			canvas.style.width = canvas.style.height = `${size}px`;
			canvas.width = canvas.height = Math.round(size * window.devicePixelRatio);
			document.body.append(canvas);
			let started: number | undefined;
			let held = 0;
			const tick = (now: number) => {
				started ??= now;
				const box = stage.getBoundingClientRect();
				const viewportWidth = document.documentElement.clientWidth;
				const keep = size * OTTER_MARGIN;
				const beside = (edge: number) =>
					(Math.min(Math.max(edge, keep), viewportWidth - keep) - box.left) / box.width;
				pullAt = beside(box.left);
				const scene = sceneAt(now - started, {
					left: (-size / 2 - box.left) / box.width,
					right: (viewportWidth + size / 2 - box.left) / box.width,
					pull: pullAt,
					taunt: beside(box.right)
				});
				if (scene.done) {
					canvas.remove();
					phase = 'done';
					return;
				}
				const top = box.bottom - size * (1 - OTTER_SINK);
				const left = box.left + scene.at * box.width - size / 2;
				canvas.style.transform = `translate(${left}px, ${top}px)`;
				const hands = top + drawOtter(context, scene.move, scene.cycle) * size;
				const sheet = body.getBoundingClientRect();
				if (scene.pulling) {
					held = Math.max(held, Math.min(sheet.height, hands - sheet.top));
				}
				screen = held + (sheet.height - held) * scene.drop;
				thud = scene.drop === 1;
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
			canvas.remove();
		};
	}
</script>

<div class="stage" {@attach otterShow}>
	<div class="compare" class:thud aria-label="Price compared with Airbnb">
		<p class="compare-head" class:unlit={staged} class:lit={phase === 'done'}>
			<span>You'll save <strong>{formatUsd(extra)}</strong> by booking with BetterGuests</span>
		</p>
		<div class="compare-body" class:staged style:--screen="{screen}px">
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
	{#if thud && phase === 'playing'}
		<div class="dust" aria-hidden="true" style:left="{pullAt * 100}%">
			{#each DUST as spread (spread)}
				<span style:--spread={spread}></span>
			{/each}
		</div>
	{/if}
</div>

<style>
	.stage {
		position: relative;
	}
	.compare {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: squircle;
	}
	.compare-head {
		margin: 0;
		padding: 12px 16px;
		background: var(--bg-accent);
		color: #fff;
		font-size: 15px;
		line-height: 1.3;
		text-align: center;
		position: relative;
		overflow: hidden;
	}
	.compare-head.unlit {
		background: transparent;
		color: var(--bg-ink-2);
	}
	.compare-head.lit {
		animation: light-up 600ms ease-out;
	}
	.compare-head.lit::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			100deg,
			transparent 30%,
			rgb(255 255 255 / 0.5) 50%,
			transparent 70%
		);
		transform: translateX(-100%);
		animation: shine 1100ms ease-in-out 600ms forwards;
		pointer-events: none;
	}
	@keyframes light-up {
		from {
			background: transparent;
			color: var(--bg-ink-2);
		}
	}
	@keyframes shine {
		to {
			transform: translateX(100%);
		}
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
	.staged {
		overflow: hidden;
	}
	.staged .ours {
		position: relative;
		background: var(--bg-card);
		transform: translateY(calc(var(--screen) - 100%));
	}
	.staged .ours::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 5px;
		border-radius: 999px;
		background: var(--bg-ink-2);
	}
	.compare.thud {
		animation: thud 280ms ease-out;
	}
	@keyframes thud {
		25% {
			transform: translateY(5px);
		}
		55% {
			transform: translateY(-2px);
		}
		80% {
			transform: translateY(1px);
		}
	}
	.dust {
		position: absolute;
		bottom: 0;
		pointer-events: none;
	}
	.dust span {
		position: absolute;
		bottom: -6px;
		left: -9px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		border: 2px solid #a98f79;
		background: #f1e2d2;
		opacity: 0;
		animation: puff 650ms cubic-bezier(0.2, 0.7, 0.3, 1);
	}
	@keyframes puff {
		from {
			opacity: 0.9;
			transform: translate(calc(var(--spread) * 30px), 0) scale(0.5);
		}
		to {
			opacity: 0;
			transform: translate(
					calc(var(--spread) * 130px),
					calc((1.1 - max(var(--spread), -1 * var(--spread))) * -34px)
				)
				scale(1.7);
		}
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
</style>
