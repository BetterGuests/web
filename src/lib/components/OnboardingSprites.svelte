<script lang="ts">
	const SHAPES = {
		house: 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10.5 19v-5h3v5',
		key: 'M9 15a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm3-2.5 7 6.5m-3-2.8-2 2',
		bed: 'M4 18v-9m0 6h16v3m0-3v-2a3 3 0 0 0-3-3h-6v5M7.5 12.5h.01',
		spark: 'M12 4c.8 4.5 3.5 7.2 8 8-4.5.8-7.2 3.5-8 8-.8-4.5-3.5-7.2-8-8 4.5-.8 7.2-3.5 8-8Z',
		heart: 'M12 19s-7-4.3-7-9.5A3.8 3.8 0 0 1 12 7a3.8 3.8 0 0 1 7 2.5C19 14.7 12 19 12 19Z',
		suitcase: 'M5 9h14v10H5zm4 0V6h6v3M9 13v2m6-2v2'
	};

	const SPRITES = [
		{ shape: 'house', x: '5%', y: '20%', size: 56, tilt: -9, seconds: 6.4 },
		{ shape: 'spark', x: '13%', y: '48%', size: 34, tilt: 12, seconds: 4.8 },
		{ shape: 'suitcase', x: '6%', y: '74%', size: 48, tilt: 7, seconds: 7.2 },
		{ shape: 'key', x: '88%', y: '17%', size: 48, tilt: 11, seconds: 5.6 },
		{ shape: 'heart', x: '82%', y: '46%', size: 34, tilt: -12, seconds: 5.1 },
		{ shape: 'bed', x: '87%', y: '72%', size: 56, tilt: -6, seconds: 6.8 }
	] as const;
</script>

<div class="sprites" aria-hidden="true">
	{#each SPRITES as sprite, index (sprite.shape)}
		<span
			class="sprite"
			style:left={sprite.x}
			style:top={sprite.y}
			style:width="{sprite.size}px"
			style:height="{sprite.size}px"
			style:--tilt="{sprite.tilt}deg"
			style:--drift="{sprite.seconds}s"
			style:--order={index}
		>
			<svg viewBox="0 0 24 24"><path d={SHAPES[sprite.shape]} /></svg>
		</span>
	{/each}
</div>

<style>
	.sprites {
		position: absolute;
		inset: 0;
		z-index: -1;
		display: none;
		overflow: hidden;
		pointer-events: none;
	}
	@media (min-width: 760px) {
		.sprites {
			display: block;
		}
	}
	.sprite {
		position: absolute;
		display: grid;
		place-items: center;
		border: 1px solid var(--bg-hairline);
		border-radius: 36%;
		background: var(--bg-card);
		color: var(--bg-accent);
		rotate: var(--tilt);
	}
	svg {
		width: 56%;
		height: 56%;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (prefers-reduced-motion: no-preference) {
		.sprite {
			animation:
				pop 700ms linear(0, 0.5 14%, 1.08 32%, 1.12 42%, 0.98 62%, 1.01 80%, 1) backwards,
				float var(--drift) ease-in-out infinite alternate;
			animation-delay: calc(var(--order) * 90ms), calc(var(--order) * -1.3s);
		}
	}
	@keyframes pop {
		from {
			opacity: 0;
			scale: 0.3;
		}
	}
	@keyframes float {
		from {
			translate: 0 -9px;
			rotate: var(--tilt);
		}
		to {
			translate: 0 9px;
			rotate: calc(var(--tilt) * -0.4);
		}
	}
</style>
