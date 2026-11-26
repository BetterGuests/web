<script lang="ts">
	interface Props {
		value: string;
		ondone: () => void;
	}

	let { value, ondone }: Props = $props();

	const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
	const BASE_SPINS = 2;
	const BASE_MS = 720;
	const STAGGER_MS = 140;

	interface Reel {
		key: number;
		digit: number | null;
		char: string;
		spins: number;
	}

	const reels = $derived(
		Array.from(value, (char, index): Reel => ({
			key: index,
			digit: /\d/.test(char) ? Number(char) : null,
			char,
			spins: BASE_SPINS + index
		}))
	);

	const lastReel = $derived(reels.findLastIndex((reel) => reel.digit !== null));
</script>

<span class="slot" aria-hidden="true">
	{#each reels as reel, index (reel.key)}
		{#if reel.digit === null}
			<span class="fixed">{reel.char}</span>
		{:else}
			<span class="window">
				<span
					class="strip"
					style:--stop={reel.spins * DIGITS.length + reel.digit}
					style:--duration={`${BASE_MS + index * STAGGER_MS}ms`}
					onanimationend={() => {
						if (index === lastReel) ondone();
					}}
				>
					{#each { length: reel.spins + 1 } as _, loop (loop)}
						{#each DIGITS as digit (digit)}<span class="digit">{digit}</span>{/each}
					{/each}
				</span>
			</span>
		{/if}
	{/each}
</span>

<style>
	.slot {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: flex-start;
		pointer-events: none;
	}
	.window {
		display: block;
		overflow: hidden;
		height: 1.1em;
		margin-inline: -0.12em;
		padding-inline: 0.12em;
		mask-image: linear-gradient(transparent, #000 22%, #000 78%, transparent);
	}
	.strip {
		display: flex;
		flex-direction: column;
		animation: reel-spin var(--duration) both;
	}
	.digit,
	.fixed {
		display: block;
		height: 1.1em;
		line-height: 1.1em;
		font-variant-numeric: tabular-nums;
	}
	@keyframes reel-spin {
		from {
			translate: 0 0;
			filter: blur(0);
			animation-timing-function: cubic-bezier(0.45, 0, 0.2, 1);
		}
		25% {
			filter: blur(2px);
		}
		70% {
			filter: blur(1px);
		}
		86% {
			translate: 0 calc((var(--stop) * -1.1em) - 0.16em);
			filter: blur(0);
			animation-timing-function: cubic-bezier(0.3, 0, 0.3, 1);
		}
		to {
			translate: 0 calc(var(--stop) * -1.1em);
			filter: blur(0);
		}
	}
</style>
