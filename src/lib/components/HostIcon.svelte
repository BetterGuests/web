<script lang="ts">
	import { HOST_ICONS, type HostIconName } from '#lib/content/hostIcons.ts';
	import type { IconMotion } from '#lib/stays/iconMotion.ts';

	interface Props {
		name: HostIconName;
		size?: number;
		motion?: IconMotion;
	}

	let { name, size = 48, motion = 'enter' }: Props = $props();
</script>

<svg class="host-icon {motion}" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
	{#each HOST_ICONS[name] as outline (outline)}
		<path d={outline} pathLength="1" />
	{/each}
</svg>

<style>
	.host-icon {
		flex-shrink: 0;
		overflow: visible;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.75;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (prefers-reduced-motion: no-preference) {
		.enter path {
			animation: host-draw-in 800ms var(--ease-out) var(--icon-delay, 0ms) backwards;
		}
		.pick path {
			animation: host-draw-pick 700ms var(--ease-out) backwards;
		}
	}
	@keyframes host-draw-in {
		from {
			stroke-dasharray: 1 1;
			stroke-dashoffset: 1;
		}
		to {
			stroke-dasharray: 1 1;
			stroke-dashoffset: 0;
		}
	}
	@keyframes host-draw-pick {
		from {
			stroke-dasharray: 1 1;
			stroke-dashoffset: 1;
		}
		to {
			stroke-dasharray: 1 1;
			stroke-dashoffset: 0;
		}
	}
</style>
