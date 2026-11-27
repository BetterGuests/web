<script lang="ts">
	let { word }: { word: string } = $props();

	const PARTICLES = 22;
	const GOLDEN_TURN = 137.508;
	const SPREAD_X = 66;
	const SPREAD_Y = 105;

	const particles = Array.from({ length: PARTICLES }, (_, index) => {
		const angle = (index * GOLDEN_TURN * Math.PI) / 180;
		const reach = 0.55 + ((index * 7) % 10) / 20;
		return {
			x: 50 + Math.cos(angle) * SPREAD_X * reach,
			y: 50 + Math.sin(angle) * SPREAD_Y * reach,
			size: 2 + (index % 4),
			delay: -((index * 0.53) % 5),
			seconds: 3.4 + (index % 5) * 0.7
		};
	});

	let frame = $state<HTMLElement>();
	let shine = $state<{ x: number; y: number }>();

	function follow(event: PointerEvent) {
		if (!frame || event.pointerType !== 'mouse') return;
		const box = frame.getBoundingClientRect();
		shine = { x: event.clientX - box.left, y: event.clientY - box.top };
	}
</script>

<svelte:window onpointermove={follow} />

<em class="shine" class:following={shine !== undefined}>
	<span class="atmosphere" aria-hidden="true">
		{#each particles as particle, index (index)}
			<span
				class="particle"
				style:left="{particle.x}%"
				style:top="{particle.y}%"
				style:--size="{particle.size}px"
				style:--delay="{particle.delay}s"
				style:--seconds="{particle.seconds}s"
			></span>
		{/each}
	</span>
	<span
		bind:this={frame}
		class="word"
		style:--x={shine ? `${shine.x}px` : undefined}
		style:--y={shine ? `${shine.y}px` : undefined}>{word}</span
	>
</em>

<style>
	.shine {
		position: relative;
		display: inline-block;
		font-style: italic;
		isolation: isolate;
	}
	.word {
		position: relative;
		display: inline-block;
		margin: 0 -0.08em -0.1em;
		padding: 0 0.12em 0.1em 0.08em;
		background:
			linear-gradient(105deg, transparent 35%, rgba(255, 200, 145, 0.95) 50%, transparent 65%) 200%
				0 / 250% 100% no-repeat,
			linear-gradient(100deg, #c74a08, var(--bg-accent) 35%, #ff9a3d 65%, var(--bg-accent));
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		-webkit-text-fill-color: transparent;
	}
	.following .word {
		background:
			radial-gradient(
				circle 1.1em at var(--x) var(--y),
				#ffd9ae,
				rgba(255, 190, 120, 0.7) 45%,
				transparent 100%
			),
			linear-gradient(100deg, #c74a08, var(--bg-accent) 35%, #ff9a3d 65%, var(--bg-accent));
		-webkit-background-clip: text;
		background-clip: text;
	}
	.atmosphere {
		position: absolute;
		inset: 0;
		z-index: -1;
		pointer-events: none;
	}
	.atmosphere::before {
		content: '';
		position: absolute;
		inset: -45% -20%;
		background: radial-gradient(
			closest-side,
			color-mix(in srgb, var(--bg-accent) 26%, transparent),
			transparent
		);
	}
	.particle {
		position: absolute;
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		background: #ffb067;
		box-shadow: 0 0 calc(var(--size) * 3) calc(var(--size) / 2) rgba(255, 140, 50, 0.55);
		opacity: 0.55;
	}
	@media (prefers-reduced-motion: no-preference) {
		.shine:not(.following) .word {
			animation: sweep 3.6s ease-in-out 1.2s infinite;
		}
		.particle {
			animation: drift var(--seconds) ease-in-out var(--delay) infinite;
		}
	}
	@keyframes sweep {
		0% {
			background-position:
				200% 0,
				0 0;
		}
		60%,
		100% {
			background-position:
				-100% 0,
				0 0;
		}
	}
	@keyframes drift {
		0%,
		100% {
			opacity: 0.15;
			translate: 0 0;
			scale: 0.7;
		}
		50% {
			opacity: 0.9;
			translate: 0 -14px;
			scale: 1.15;
		}
	}
</style>
