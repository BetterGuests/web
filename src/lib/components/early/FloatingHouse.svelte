<script lang="ts">
	import { leanToward } from '#lib/ui/cursorLean.ts';

	let { size = 144, lazy = false }: { size?: number; lazy?: boolean } = $props();

	const REACH_PX = 420;

	let frame = $state<HTMLDivElement>();
	let lean = $state({ x: 0, y: 0 });

	function follow(event: PointerEvent) {
		if (!frame || event.pointerType !== 'mouse') return;
		lean = leanToward(
			{ x: event.clientX, y: event.clientY },
			frame.getBoundingClientRect(),
			REACH_PX
		);
	}
</script>

<svelte:window onpointermove={follow} />

<div
	bind:this={frame}
	class="house"
	style:--size="{size}px"
	style:--lean-x={lean.x}
	style:--lean-y={lean.y}
>
	<div class="float">
		<img
			src="/icons/house.webp"
			alt=""
			width={size}
			height={size}
			loading={lazy ? 'lazy' : 'eager'}
			draggable="false"
		/>
	</div>
</div>

<style>
	.house {
		width: var(--size);
		height: var(--size);
		perspective: 600px;
		user-select: none;
	}
	.float,
	img {
		width: 100%;
		height: 100%;
	}
	img {
		display: block;
		object-fit: contain;
	}
	@media (prefers-reduced-motion: no-preference) {
		img {
			transform: translate3d(calc(var(--lean-x) * 16px), calc(var(--lean-y) * 12px), 0)
				rotateY(calc(var(--lean-x) * 18deg)) rotateX(calc(var(--lean-y) * -12deg));
			transition:
				transform 260ms var(--bg-card-ease),
				scale 320ms var(--bg-card-ease),
				filter 320ms var(--bg-card-ease);
		}
		.house:hover img {
			scale: 1.12;
			filter: drop-shadow(0 22px 18px rgba(0, 0, 0, 0.28));
		}
		.house:hover .float {
			animation: house-hover 1.8s ease-in-out infinite;
		}
	}
	@keyframes house-hover {
		50% {
			translate: 0 -12px;
		}
	}
	@media (max-width: 720px) {
		.house {
			width: calc(var(--size) * 0.78);
			height: calc(var(--size) * 0.78);
		}
	}
</style>
