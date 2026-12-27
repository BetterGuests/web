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
		perNight?: boolean;
	}

	let { charge, airbnbTotal, extra, href, perNight = false }: Props = $props();

	const PHONE_QUERY = '(max-width: 720px)';
	const OTTER_MAX = 190;
	const OTTER_SHARE = 0.54;
	const OTTER_SINK = 0.08;
	const GRIP_PHASE = 0;
	const OTTER_MARGIN = 0.26;
	const DUST = [-1, -0.7, -0.42, -0.18, 0.2, 0.45, 0.72, 1];

	let phase = $state<'idle' | 'waiting' | 'playing' | 'done'>('idle');
	let pull = $state(0);
	let landed = $state(false);
	let headHeight = $state(0);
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
		const canvas = document.createElement('canvas');
		const context = canvas.getContext('2d');
		if (!context || prefersReducedMotion()) return;
		canvas.setAttribute('aria-hidden', 'true');
		canvas.style.cssText = 'position:absolute;top:0;left:0;z-index:70;pointer-events:none';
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
			stage.append(canvas);
			let started: number | undefined;
			const reach = (drawOtter(context, 'drag', GRIP_PHASE) - 0.5) * size;
			const tick = (now: number) => {
				started ??= now;
				const box = stage.getBoundingClientRect();
				const viewportWidth = document.documentElement.clientWidth;
				const keep = size * OTTER_MARGIN;
				const beside = (edge: number) =>
					(Math.min(Math.max(edge, keep), viewportWidth - keep) - box.left) / box.width;
				const scene = sceneAt(now - started, {
					left: (-size / 2 - box.left) / box.width,
					right: (viewportWidth + size / 2 - box.left) / box.width,
					grab: reach / box.width,
					release: 0.5 + reach / box.width,
					taunt: beside(box.right)
				});
				if (scene.done) {
					canvas.remove();
					phase = 'done';
					return;
				}
				const top = stage.offsetHeight - size * (1 - OTTER_SINK);
				const left = scene.at * box.width - size / 2;
				const flip = scene.mirrored ? ' scaleX(-1)' : '';
				canvas.style.transform = `translate(${left}px, ${top}px)${flip}`;
				drawOtter(context, scene.move, scene.cycle);
				pull = scene.pull;
				landed = scene.landed;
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
	<div
		class="compare"
		class:short={staged && !landed}
		class:thud={landed}
		style:--head="{headHeight}px"
		aria-label="Price compared with Airbnb"
	>
		<div class="compare-banner">
			<div class="compare-clip">
				<p bind:offsetHeight={headHeight} class="compare-head" class:lit={landed}>
					<span>
						You'll save <strong>{formatUsd(extra)}</strong>
						{perNight ? 'a night ' : ''}by booking with BetterGuests
					</span>
				</p>
			</div>
		</div>
		<div class="compare-body" class:staged style:--pull={pull}>
			<div class="compare-col ours">
				<div class="ours-content">
					<Logo linked={false} />
					<span class="compare-price">{formatUsd(charge)}</span>
					<span class="compare-pill best">Best price</span>
				</div>
			</div>
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				class="compare-col compare-link theirs"
				{href}
				target="_blank"
				rel="noopener noreferrer"
				aria-label="View this stay on Airbnb, {formatUsd(airbnbTotal)}{perNight ? ' a night' : ''}"
			>
				<AirbnbLogo />
				<span class="compare-price">{formatUsd(airbnbTotal)}</span>
				<span class="compare-pill more">{formatUsd(extra)} more</span>
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</div>
	</div>
	{#if landed && phase === 'playing'}
		<div class="dust" aria-hidden="true">
			{#each DUST as spread (spread)}
				<span style:--spread={spread}></span>
			{/each}
		</div>
	{/if}
</div>

<style>
	.stage {
		position: relative;
		display: flow-root;
	}
	.compare {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
	}
	.compare.short {
		margin-top: var(--head);
	}
	.compare-banner {
		display: grid;
		grid-template-rows: 1fr;
	}
	.short .compare-banner {
		grid-template-rows: 0fr;
	}
	.compare-clip {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		min-height: 0;
		overflow: hidden;
	}
	.thud .compare-banner {
		transition: grid-template-rows 500ms var(--bg-card-ease);
	}
	.compare-head {
		flex-shrink: 0;
		margin: 0;
		padding: 12px 16px;
		border-bottom: 1px solid var(--bg-hairline);
		background: transparent;
		color: var(--bg-ink);
		font-size: 15px;
		line-height: 1.3;
		text-align: center;
		position: relative;
		overflow: hidden;
	}
	.compare-head.lit {
		animation: fade-in 600ms ease-out;
	}
	.compare-head.lit::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			100deg,
			transparent 30%,
			color-mix(in srgb, var(--bg-accent) 28%, transparent) 50%,
			transparent 70%
		);
		translate: -100% 0;
		animation: shine 1100ms ease-in-out 600ms forwards;
		pointer-events: none;
	}
	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}
	@keyframes shine {
		to {
			translate: 100% 0;
		}
	}
	.compare-head strong {
		color: inherit;
	}
	.compare-body {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		height: fit-content;
		container-type: inline-size;
	}
	.compare-col,
	.ours-content {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		height: 100%;
		box-sizing: border-box;
		min-width: 0;
		padding: 16px 8px;
	}
	.compare-col.ours {
		padding: 0;
		overflow: hidden;
	}
	.ours-content {
		width: 100%;
		padding: 16px 8px;
	}
	.compare-col + .compare-col {
		border-left: 1px solid var(--bg-hairline);
	}
	.compare-col :global(:is(.brand, .airbnb-logo)) {
		--compare-logo: min(19px, 5cqi);
		gap: 6px;
		height: calc(var(--compare-logo) * 1.15);
		max-width: 100%;
	}
	.compare-col :global(:is(.brand, .airbnb-logo) .wordmark) {
		font-size: var(--compare-logo);
		line-height: 1;
		white-space: nowrap;
	}
	.compare-col :global(:is(.brand, .airbnb-logo) svg) {
		flex-shrink: 0;
		width: calc(var(--compare-logo) * 1.15);
		height: calc(var(--compare-logo) * 1.15);
	}
	.compare-col :global(.airbnb-logo svg) {
		width: calc(var(--compare-logo) * 1.07);
		height: calc(var(--compare-logo) * 1.07);
	}
	.staged {
		grid-template-columns: calc(var(--pull) * 50%) minmax(0, 1fr);
	}
	.staged .ours {
		position: relative;
		align-items: flex-end;
		background: var(--bg-card);
	}
	.staged .ours-content {
		flex: none;
		width: 50cqi;
	}
	.staged .ours::after {
		content: '';
		position: absolute;
		inset: 0 0 0 auto;
		width: 5px;
		border-radius: 999px;
		background: var(--bg-ink-2);
		opacity: min(1, var(--pull) * 20);
	}
	.thud .staged .ours::after {
		display: none;
	}
	.compare.thud {
		animation: thud 280ms ease-out;
		transition: margin-top 500ms var(--bg-card-ease);
	}
	@keyframes thud {
		25% {
			translate: 0 5px;
		}
		55% {
			translate: 0 -2px;
		}
		80% {
			translate: 0 1px;
		}
	}
	.dust {
		position: absolute;
		bottom: 0;
		left: 50%;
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
