<script lang="ts">
	import { OtterMotion } from '#lib/brand/index.ts';
	import { ART_SIZE, type Sticker } from '#lib/messages/stickers.ts';

	interface Props {
		sticker: Sticker;
		size?: string;
	}

	let { sticker, size = '100%' }: Props = $props();
</script>

<span
	class="art"
	style:width={size}
	style:--zoom={ART_SIZE / sticker.side}
	style:--x="{(-100 * sticker.left) / ART_SIZE}%"
	style:--y="{(-100 * sticker.top) / ART_SIZE}%"
>
	<OtterMotion motion={sticker.motion} />
</span>

<style>
	.art {
		display: block;
		max-width: 100%;
		aspect-ratio: 1;
		overflow: hidden;
	}
	.art :global(canvas) {
		transform: scale(var(--zoom)) translate(var(--x), var(--y));
		transform-origin: 0 0;
	}
</style>
