<script lang="ts">
	import left from '#lib/assets/laurels/left.webp';
	import right from '#lib/assets/laurels/right.webp';

	let { side, size = 56 }: { side: 'left' | 'right'; size?: number } = $props();

	const SOURCE = { width: 240, height: 365 };
	const SOURCES = { left, right };
</script>

<img
	src={SOURCES[side]}
	width={Math.round((size * SOURCE.width) / SOURCE.height)}
	height={size}
	alt=""
/>

<style>
	img {
		flex: none;
	}
</style>
