<script lang="ts">
	const SPRITES = [
		{ art: '/icons/house.webp', x: '5%', y: '20%', size: 88, tilt: -9, seconds: 6.4 },
		{ art: '/icons/desk-bell.webp', x: '11%', y: '48%', size: 64, tilt: 10, seconds: 4.8 },
		{ art: '/icons/leather-suitcase.png', x: '5%', y: '73%', size: 80, tilt: 7, seconds: 7.2 },
		{ art: '/icons/key-tag.png', x: '86%', y: '17%', size: 76, tilt: 11, seconds: 5.6 },
		{ art: '/icons/compass.webp', x: '81%', y: '46%', size: 64, tilt: -12, seconds: 5.1 },
		{ art: '/icons/bed.webp', x: '85%', y: '71%', size: 96, tilt: -6, seconds: 6.8 }
	];
</script>

<div class="sprites" aria-hidden="true">
	{#each SPRITES as sprite, index (sprite.art)}
		<img
			class="sprite"
			src={sprite.art}
			alt=""
			draggable="false"
			style:left={sprite.x}
			style:top={sprite.y}
			style:width="{sprite.size}px"
			style:--tilt="{sprite.tilt}deg"
			style:--drift="{sprite.seconds}s"
			style:--order={index}
		/>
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
		height: auto;
		rotate: var(--tilt);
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
