<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { BarFills } from '#lib/stays/listingBar.ts';

	interface Props {
		fills: BarFills;
		label: string;
		back?: Snippet;
		children?: Snippet;
		note?: Snippet;
	}

	let { fills, label, back, children, note }: Props = $props();

	const SECTION_NAMES = ['place', 'media', 'publish'] as const;
	const PERCENT = 100;

	const percent = $derived(
		Math.round((fills.reduce((sum, fill) => sum + fill, 0) / fills.length) * PERCENT)
	);
</script>

<div class="step-bar">
	<div
		class="track"
		role="progressbar"
		aria-label="Listing progress"
		aria-valuemin={0}
		aria-valuemax={PERCENT}
		aria-valuenow={percent}
		aria-valuetext={label}
	>
		{#each SECTION_NAMES as name, index (name)}
			<span class="section" class:complete={fills[index] === 1} style:--order={index}>
				<span class="fill" style:scale="{fills[index]} 1"></span>
			</span>
		{/each}
	</div>
	{#if note}<div class="note">{@render note()}</div>{/if}
	<div class="actions">
		<div class="start">{@render back?.()}</div>
		<div class="end">{@render children?.()}</div>
	</div>
</div>

<style>
	.step-bar {
		flex-shrink: 0;
		width: 100%;
		padding-bottom: max(12px, env(safe-area-inset-bottom));
		background: var(--bg-ground);
	}
	.track {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 6px;
	}
	.section {
		height: 5px;
		overflow: hidden;
		background: var(--bg-hairline);
	}
	.fill {
		display: block;
		height: 100%;
		background: var(--bg-ink);
		transform-origin: left;
	}
	.note {
		padding: 10px var(--bg-page-x) 0;
		text-align: center;
	}
	.start :global(.bg-button.ghost) {
		color: var(--bg-ink);
		text-decoration: none;
	}
	.start :global(.bg-button.ghost:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.start :global(.bg-button.ghost:not(:disabled):not([aria-disabled]):hover) {
			background: color-mix(in srgb, var(--bg-ink) 8%, transparent);
			color: var(--bg-ink);
		}
	}
	.actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 48px;
		padding: 12px var(--bg-page-x) 0;
	}
	.end {
		display: flex;
		justify-content: flex-end;
		min-width: 0;
		margin-left: auto;
	}
	.end :global(.bg-button) {
		min-width: 128px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.fill {
			transition: scale var(--spring-smooth-time) var(--spring-smooth);
			animation: section-fill var(--spring-smooth-time) var(--spring-smooth)
				calc(var(--order) * 140ms) backwards;
		}
		.section.complete {
			animation: section-boop 420ms var(--ease-out) calc(var(--order) * 140ms + 260ms);
		}
	}
	@keyframes section-fill {
		from {
			scale: 0 1;
		}
	}
	@keyframes section-boop {
		40% {
			scale: 1 1.9;
		}
		70% {
			scale: 1 0.85;
		}
	}
</style>
