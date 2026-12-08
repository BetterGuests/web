<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { fade, slide } from 'svelte/transition';
	import { motionMs } from '#lib/ui/motion.ts';

	let { questions }: { questions: readonly { question: string; answer: string }[] } = $props();

	const OPEN_MS = 360;
	const TEXT_MS = 280;
	const TEXT_DELAY_MS = 90;

	const id = $props.id();
	let open = $state<string | null>(null);
</script>

<div class="list">
	{#each questions as item, index (item.question)}
		{@const expanded = open === item.question}
		<div class="item" class:expanded>
			<h3>
				<button
					type="button"
					id="{id}-question-{index}"
					aria-expanded={expanded}
					aria-controls="{id}-answer-{index}"
					onclick={() => {
						open = expanded ? null : item.question;
					}}
				>
					{item.question}
					<span class="mark" aria-hidden="true">+</span>
				</button>
			</h3>
			<div id="{id}-answer-{index}" role="region" aria-labelledby="{id}-question-{index}">
				{#if expanded}
					<div transition:slide={{ duration: motionMs(OPEN_MS), easing: cubicOut }}>
						<p in:fade={{ duration: motionMs(TEXT_MS), delay: motionMs(TEXT_DELAY_MS) }}>
							{item.answer}
						</p>
					</div>
				{/if}
			</div>
		</div>
	{/each}
</div>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: 100%;
	}
	.item {
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
	}
	h3 {
		margin: 0;
	}
	button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		width: 100%;
		min-height: 56px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: transparent;
		color: var(--bg-ink);
		font-family: inherit;
		font-size: 16px;
		font-weight: 500;
		text-align: left;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.mark {
		color: var(--bg-ink-3);
		font-size: 22px;
		font-weight: 400;
	}
	.expanded .mark {
		color: var(--bg-accent);
		rotate: 45deg;
	}
	p {
		margin: 0;
		padding: 0 20px 20px;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	@media (prefers-reduced-motion: no-preference) {
		.mark {
			transition:
				rotate var(--bg-card-time) var(--bg-card-ease),
				color var(--bg-hover-time) var(--bg-hover-ease);
		}
		.item {
			transition: box-shadow var(--bg-card-time) var(--bg-card-ease);
		}
		.item.expanded {
			box-shadow: var(--bg-shadow-raised);
		}
	}
</style>
