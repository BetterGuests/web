<script lang="ts">
	import { armSketchSound, playSketchSound } from '#lib/ui/sketchSound.ts';

	interface Props {
		drawing?: boolean;
		pace?: number;
		ondrawend?: () => void;
	}

	let { drawing = false, pace = 1, ondrawend }: Props = $props();

	const HYPHEN_PATH = 'M2765 -305H3025V-195H2765Z';
	const AFTER_HYPHEN_SHIFT = 174;

	const GLYPHS = [
		{
			d: 'M357 12C495 12 582 -97 582 -267C582 -437 495 -546 357 -546C283 -546 226 -506 198 -458V-710H70V0H192L195 -79C225 -22 282 12 357 12ZM328 -92C246 -92 198 -158 198 -267C198 -378 246 -442 329 -442C402 -442 449 -378 449 -267C449 -158 401 -92 328 -92Z'
		},
		{
			d: 'M862 12C985 12 1076 -52 1105 -156L974 -164C958 -117 920 -90 863 -90C786 -90 737 -137 733 -231H1112V-260C1112 -440 1012 -546 859 -546C702 -546 600 -435 600 -267C600 -98 702 12 862 12ZM733 -317C743 -400 790 -445 859 -445C927 -445 974 -404 980 -317Z'
		},
		{
			d: 'M1376 0H1490V-99H1415C1370 -99 1349 -115 1349 -165V-435H1490V-534H1349V-659H1221V-534H1137V-435H1221V-153C1221 -47 1270 0 1376 0Z'
		},
		{
			d: 'M1743 0H1857V-99H1782C1737 -99 1716 -115 1716 -165V-435H1857V-534H1716V-659H1588V-534H1504V-435H1588V-153C1588 -47 1637 0 1743 0Z'
		},
		{
			d: 'M2127 12C2250 12 2341 -52 2370 -156L2239 -164C2223 -117 2185 -90 2128 -90C2051 -90 2002 -137 1998 -231H2377V-260C2377 -440 2277 -546 2124 -546C1967 -546 1865 -435 1865 -267C1865 -98 1967 12 2127 12ZM1998 -317C2008 -400 2055 -445 2124 -445C2192 -445 2239 -404 2245 -317Z'
		},
		{
			d: 'M2427 0H2555V-308C2555 -390 2595 -424 2677 -424H2727V-534H2678C2612 -534 2571 -502 2550 -430L2547 -534H2427Z'
		},
		{
			d: HYPHEN_PATH
		},
		{
			d: 'M3180 162C3332 162 3432 90 3432 -47V-534H3307V-451C3281 -509 3223 -546 3146 -546C3014 -546 2921 -438 2921 -285C2921 -130 3015 -26 3148 -26C3217 -26 3278 -60 3303 -112V-44C3303 31 3259 65 3180 65C3111 65 3082 42 3069 1L2937 10C2961 101 3039 162 3180 162ZM3178 -126C3102 -126 3054 -188 3054 -286C3054 -384 3100 -446 3178 -446C3255 -446 3305 -385 3304 -286C3303 -186 3254 -126 3178 -126Z'
		},
		{
			d: 'M3688 12C3766 12 3821 -22 3849 -87L3851 0H3968V-534H3840V-227C3840 -139 3800 -92 3731 -92C3669 -92 3640 -132 3640 -222V-534H3512V-190C3512 -63 3579 12 3688 12Z'
		},
		{
			d: 'M4280 12C4403 12 4494 -52 4523 -156L4392 -164C4376 -117 4338 -90 4281 -90C4204 -90 4155 -137 4151 -231H4530V-260C4530 -440 4430 -546 4277 -546C4120 -546 4018 -435 4018 -267C4018 -98 4120 12 4280 12ZM4151 -317C4161 -400 4208 -445 4277 -445C4345 -445 4392 -404 4398 -317Z'
		},
		{
			d: 'M4797 12C4934 12 5023 -45 5023 -148C5023 -237 4969 -284 4804 -309C4724 -322 4699 -339 4699 -382C4699 -421 4730 -448 4791 -448C4861 -448 4891 -410 4894 -360L5024 -366C5015 -465 4947 -546 4793 -546C4645 -546 4567 -477 4567 -378C4567 -287 4615 -243 4777 -215C4872 -198 4890 -182 4890 -146C4890 -104 4857 -86 4798 -86C4721 -86 4689 -118 4680 -174L4549 -168C4557 -63 4634 12 4797 12Z'
		},
		{
			d: 'M5287 0H5401V-99H5326C5281 -99 5260 -115 5260 -165V-435H5401V-534H5260V-659H5132V-534H5048V-435H5132V-153C5132 -47 5181 0 5287 0Z'
		},
		{
			d: 'M5657 12C5794 12 5883 -45 5883 -148C5883 -237 5829 -284 5664 -309C5584 -322 5559 -339 5559 -382C5559 -421 5590 -448 5651 -448C5721 -448 5751 -410 5754 -360L5884 -366C5875 -465 5807 -546 5653 -546C5505 -546 5427 -477 5427 -378C5427 -287 5475 -243 5637 -215C5732 -198 5750 -182 5750 -146C5750 -104 5717 -86 5658 -86C5581 -86 5549 -118 5540 -174L5409 -168C5417 -63 5494 12 5657 12Z'
		}
	];
	const LAST = GLYPHS.length - 1;
	const HYPHEN = GLYPHS.findIndex((glyph) => glyph.d === HYPHEN_PATH);

	$effect(() => armSketchSound());

	function begin(event: AnimationEvent, index: number) {
		if (index === 0 && event.animationName.endsWith('ink-trace')) void playSketchSound(1 / pace);
	}

	function finish(event: AnimationEvent, index: number) {
		if (index === LAST && event.animationName.endsWith('ink-fill')) ondrawend?.();
	}
</script>

<svg
	class="wordmark-svg"
	class:drawing
	style:--pace={pace}
	viewBox="-40 -750 6137 960"
	role="img"
	aria-label="Better Guests"
>
	{#each GLYPHS as glyph, index (index)}
		<path
			class="glyph"
			style:--i={index}
			d={glyph.d}
			transform={index > HYPHEN ? `translate(${AFTER_HYPHEN_SHIFT} 0)` : undefined}
			pathLength="1"
			onanimationstart={(event) => {
				begin(event, index);
			}}
			onanimationend={(event) => {
				finish(event, index);
			}}
		/>
	{/each}
</svg>

<style>
	.wordmark-svg {
		display: block;
		width: 6.137em;
		height: 0.96em;
		overflow: visible;
		fill: currentColor;
		stroke: currentColor;
		stroke-width: 0;
		stroke-linejoin: round;
	}
	.glyph {
		stroke-dasharray: 1;
		stroke-dashoffset: 0;
	}
	@keyframes ink-trace {
		from {
			stroke-dashoffset: 1;
			stroke-width: 34px;
		}
		to {
			stroke-dashoffset: 0;
			stroke-width: 34px;
		}
	}
	@keyframes ink-fill {
		from {
			fill-opacity: 0;
			stroke-width: 34px;
		}
		to {
			fill-opacity: 1;
			stroke-width: 0;
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.drawing .glyph {
			animation:
				ink-trace calc(var(--pace) * 520ms) cubic-bezier(0.5, 0, 0.2, 1) both,
				ink-fill calc(var(--pace) * 340ms) ease-out both;
			animation-delay:
				calc(620ms + var(--pace) * var(--i) * 80ms),
				calc(620ms + var(--pace) * (var(--i) * 80ms + 360ms));
		}
	}
</style>
