<script lang="ts">
	let { size = 48, mirrored = false }: { size?: number; mirrored?: boolean } = $props();

	const LEAVES = [
		{ x: 19, y: 10, turn: -8 },
		{ x: 12, y: 21, turn: -24 },
		{ x: 11, y: 34, turn: -46 },
		{ x: 17, y: 46, turn: -72 }
	];

	const gradientId = $props.id();
</script>

<svg
	class="laurel"
	class:mirrored
	width={size / 2}
	height={size}
	viewBox="0 0 32 64"
	aria-hidden="true"
>
	<defs>
		<linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="#fbe49a" />
			<stop offset="0.5" stop-color="#d9a528" />
			<stop offset="1" stop-color="#8a6112" />
		</linearGradient>
	</defs>
	<path
		d="M22 8C8 18 4 42 24 57c3 2 5-2 2-3"
		fill="none"
		stroke="url(#{gradientId})"
		stroke-width="2.5"
		stroke-linecap="round"
	/>
	{#each LEAVES as leaf (leaf.y)}
		<ellipse
			cx={leaf.x}
			cy={leaf.y}
			rx="5"
			ry="9"
			fill="url(#{gradientId})"
			transform="rotate({leaf.turn} {leaf.x} {leaf.y})"
		/>
	{/each}
</svg>

<style>
	.laurel {
		flex: none;
		filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.25));
	}
	.mirrored {
		scale: -1 1;
	}
</style>
