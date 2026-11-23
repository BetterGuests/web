<script lang="ts">
	import { CONFETTI_PALETTE, prefersReducedMotion } from './celebrate.ts';

	interface Particle {
		angle: number;
		distance: number;
		size: number;
		color: string;
	}

	interface Burst {
		id: number;
		particles: Particle[];
	}

	interface Props {
		title: string;
		favorite?: boolean;
		ontoggle?: (celebrate: () => void) => unknown;
		inset?: string;
	}

	let { title, favorite = false, ontoggle, inset = '12px' }: Props = $props();

	const BOOKMARK = 'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z';
	const BURST_COUNT = 10;
	const BURST_DURATION = 560;
	const BURST_CLEANUP_PADDING = 200;

	let bursts = $state<Burst[]>([]);
	let burstId = 0;

	function toggle() {
		ontoggle?.(celebrate);
	}

	function celebrate() {
		if (!prefersReducedMotion()) {
			const id = ++burstId;
			bursts.push({
				id,
				particles: Array.from({ length: BURST_COUNT }, (_, i) => ({
					angle: (360 / BURST_COUNT) * i + (Math.random() * 16 - 8),
					distance: i % 2 ? 22 + Math.random() * 6 : 30 + Math.random() * 8,
					size: i % 2 ? 4 : 6,
					color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length] ?? ''
				}))
			});
			setTimeout(
				() => (bursts = bursts.filter((b) => b.id !== id)),
				BURST_DURATION + BURST_CLEANUP_PADDING
			);
		}
	}
</script>

<button
	type="button"
	class="favorite"
	class:on={favorite}
	aria-label="Save {title}"
	aria-pressed={favorite}
	onclick={toggle}
	style:--inset={inset}
	style:--burst-duration="{BURST_DURATION}ms"
>
	<svg class="clip" width="0" height="0" aria-hidden="true">
		<clipPath id="bg-bookmark-clip" clipPathUnits="objectBoundingBox">
			<path transform="scale(0.0833 0.0625) translate(-6 -4)" d={BOOKMARK} />
		</clipPath>
	</svg>
	<span class="frost" aria-hidden="true"><span class="fill"></span></span>
	<svg class="outline" width="15" height="20" viewBox="6 4 12 16" aria-hidden="true">
		<path d={BOOKMARK} />
	</svg>
	{#each bursts as burst (burst.id)}
		<span class="ring" aria-hidden="true"></span>
		{#each burst.particles as p, i (i)}
			<span
				class="spark"
				aria-hidden="true"
				style:--angle="{p.angle}deg"
				style:--distance="{p.distance}px"
				style:--size="{p.size}px"
				style:background={p.color}
			></span>
		{/each}
	{/each}
</button>

<style>
	.favorite {
		position: absolute;
		z-index: 1;
		top: var(--inset);
		right: var(--inset);
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		background: none;
		color: #fff;
		cursor: pointer;
	}
	.favorite::before {
		content: '';
		position: absolute;
		inset: -8px;
	}
	.clip {
		position: absolute;
		pointer-events: none;
	}
	.frost {
		position: absolute;
		inset: 0;
		width: 15px;
		height: 20px;
		margin: auto;
		overflow: hidden;
		clip-path: url(#bg-bookmark-clip);
	}
	.fill {
		position: absolute;
		inset: 0;
		background: rgb(255 255 255 / 0.45);
	}
	.outline {
		position: relative;
		overflow: visible;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.2;
		stroke-linejoin: round;
		filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.3));
	}
	.favorite.on .fill {
		background: var(--bg-accent);
	}
	.favorite:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: 4px;
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.favorite {
			transition: scale var(--bg-hover-time) var(--bg-hover-ease);
		}
		.favorite:hover {
			scale: 1.05;
		}
		.favorite:active {
			scale: 0.92;
		}
	}
	.spark,
	.ring {
		position: absolute;
		inset: 0;
		margin: auto;
		pointer-events: none;
		user-select: none;
	}
	.spark {
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		opacity: 0;
	}
	.ring {
		width: 40px;
		height: 40px;
		border: 1.5px solid var(--bg-accent);
		border-radius: 50%;
		opacity: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.favorite.on .outline {
			animation: save-in var(--bg-card-time) var(--bg-card-ease);
		}
		.spark {
			animation:
				spark-fly var(--burst-duration) var(--bg-card-ease) forwards,
				spark-fade var(--burst-duration) ease-in forwards;
		}
		.ring {
			animation: ring-out calc(var(--burst-duration) * 0.7) ease-out forwards;
		}
	}
	@keyframes save-in {
		from {
			scale: 0.7;
		}
	}
	@keyframes spark-fly {
		from {
			transform: rotate(var(--angle)) translateX(8px) scale(1);
		}
		to {
			transform: rotate(var(--angle)) translateX(var(--distance)) scale(0.4);
		}
	}
	@keyframes spark-fade {
		0%,
		50% {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}
	@keyframes ring-out {
		from {
			opacity: 0.8;
			scale: 0.6;
		}
		to {
			opacity: 0;
			scale: 1.5;
		}
	}
</style>
