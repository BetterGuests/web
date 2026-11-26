<script lang="ts">
	import { onMount } from 'svelte';
	import type { SavedCard } from '#lib/billing/cards.ts';
	import CardFace from './CardFace.svelte';

	interface Props {
		card: SavedCard;
		oninserted: () => void;
		ontint?: (color: string) => void;
	}

	let { card, oninserted, ontint }: Props = $props();

	const CARD_WIDTH = 240;
	const CARD_HEIGHT = Math.round(CARD_WIDTH / 1.586);
	const INSERT_MS = 1500;
	const HELD = 0.5;
	const SLOT_ANGLE = 24;
	const SLOT_SCALE_X = 0.13;
	const SLOT_SCALE_Y = 0.06;
	const ABOVE_TERMINAL = 3;
	const BEHIND_TERMINAL = 1;
	const SETTLE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
	const DIVE = 'cubic-bezier(0.55, 0, 0.25, 1)';

	let flyer = $state<HTMLDivElement>();

	function at(x: number, y: number, angle: number, scaleX: number, scaleY = scaleX): string {
		return `translate(${x - CARD_WIDTH / 2}px, ${y - CARD_HEIGHT / 2}px) rotate(${angle}deg) scale(${scaleX}, ${scaleY})`;
	}

	onMount(() => {
		if (!flyer) return;
		const face = flyer.querySelector<HTMLElement>('.face');
		if (face) ontint?.(getComputedStyle(face).getPropertyValue('--from'));

		const flight = flyer.animate(
			[
				{
					offset: 0,
					transform: at(-34, 128, -14, 0.5),
					opacity: 0,
					zIndex: ABOVE_TERMINAL,
					easing: SETTLE
				},
				{ offset: 0.2, transform: at(-34, 106, -8, 0.5), opacity: 1, zIndex: ABOVE_TERMINAL },
				{
					offset: HELD,
					transform: at(-30, 102, -4, 0.5),
					opacity: 1,
					zIndex: ABOVE_TERMINAL,
					easing: DIVE
				},
				{
					offset: 0.84,
					transform: at(36, 110, SLOT_ANGLE, SLOT_SCALE_X, SLOT_SCALE_Y),
					opacity: 1,
					zIndex: ABOVE_TERMINAL
				},
				{
					offset: 0.85,
					transform: at(37, 109, SLOT_ANGLE, SLOT_SCALE_X, SLOT_SCALE_Y),
					opacity: 1,
					zIndex: BEHIND_TERMINAL,
					easing: 'ease-in'
				},
				{
					offset: 1,
					transform: at(50, 97, SLOT_ANGLE, SLOT_SCALE_X, SLOT_SCALE_Y),
					opacity: 1,
					zIndex: BEHIND_TERMINAL
				}
			],
			{ duration: INSERT_MS, fill: 'forwards' }
		);
		flight.finished.then(oninserted, () => undefined);
		return () => {
			flight.cancel();
		};
	});
</script>

<div
	bind:this={flyer}
	class="flyer"
	style:width="{CARD_WIDTH}px"
	style:height="{CARD_HEIGHT}px"
	aria-hidden="true"
>
	<CardFace {card} />
</div>

<style>
	.flyer {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 3;
		border-radius: 16px;
		box-shadow: 0 18px 30px -14px rgba(0, 0, 0, 0.55);
		opacity: 0;
		transform-origin: center;
		container-type: inline-size;
		pointer-events: none;
	}
</style>
