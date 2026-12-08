<script lang="ts">
	const COUNT = 18;
	const NEAR = 70;
	const SPREAD = 70;

	const sparks = Array.from({ length: COUNT }, (_, index) => {
		const angle = ((index + Math.random() * 0.6) / COUNT) * Math.PI * 2;
		const distance = NEAR + Math.random() * SPREAD;
		return {
			x: Math.cos(angle) * distance,
			y: Math.sin(angle) * distance,
			size: 6 + Math.random() * 6,
			delay: Math.random() * 90
		};
	});
</script>

<span class="burst" aria-hidden="true">
	{#each sparks as spark, index (index)}
		<i
			class:ink={index % 3 === 0}
			style:--x="{spark.x}px"
			style:--y="{spark.y}px"
			style:--size="{spark.size}px"
			style:animation-delay="{spark.delay}ms"
		></i>
	{/each}
</span>

<style>
	.burst {
		position: absolute;
		top: 50%;
		left: 50%;
		pointer-events: none;
	}
	i {
		position: absolute;
		width: var(--size);
		height: var(--size);
		margin: calc(var(--size) / -2);
		border-radius: 40%;
		background: var(--bg-accent);
		opacity: 0;
	}
	i.ink {
		background: var(--bg-ink);
	}
	@media (prefers-reduced-motion: no-preference) {
		i {
			animation: fly 850ms cubic-bezier(0.15, 0.7, 0.3, 1) forwards;
		}
	}
	@keyframes fly {
		from {
			opacity: 1;
			translate: 0 0;
			scale: 1;
		}
		70% {
			opacity: 1;
		}
		to {
			opacity: 0;
			translate: var(--x) var(--y);
			scale: 0.2;
			rotate: 220deg;
		}
	}
</style>
