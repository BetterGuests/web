<script lang="ts">
	import { tick } from 'svelte';
	import { Button } from '#lib/brand/index.ts';
	import CashbackArt from '#lib/components/CashbackArt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { CASHBACK_STEPS } from '#lib/cashback/cashbackSteps.ts';
	import { closeHowItWorks, howItWorks } from '#lib/content/howItWorks.svelte.ts';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';

	const LAST = CASHBACK_STEPS.length - 1;

	let track = $state<HTMLElement>();
	let current = $state(0);

	$effect(() => {
		if (!howItWorks.isOpen) return;
		current = 0;
		void tick().then(() => {
			track?.scrollTo({ left: 0, behavior: 'instant' });
		});
	});

	function handleScroll() {
		if (!track || track.clientWidth === 0) return;
		current = Math.round(track.scrollLeft / track.clientWidth);
	}

	function goTo(index: number) {
		if (!track) return;
		const target = Math.min(LAST, Math.max(0, index));
		track.scrollTo({
			left: target * track.clientWidth,
			behavior: prefersReducedMotion() ? 'instant' : 'smooth'
		});
	}

	function advance() {
		if (current === LAST) closeHowItWorks();
		else goTo(current + 1);
	}

	function handleKey(event: KeyboardEvent) {
		if (!howItWorks.isOpen) return;
		if (event.key === 'ArrowRight') goTo(current + 1);
		else if (event.key === 'ArrowLeft') goTo(current - 1);
	}
</script>

<svelte:window onkeydown={handleKey} />

<Modal bare title="How cashback works" bind:open={howItWorks.isOpen} onclose={closeHowItWorks}>
	<div class="deck">
		<div class="track" bind:this={track} onscroll={handleScroll}>
			{#each CASHBACK_STEPS as step, index (step.key)}
				<section
					class="slide"
					aria-roledescription="slide"
					aria-label="{index + 1} of {CASHBACK_STEPS.length}"
				>
					<div class="art">
						<CashbackArt name={step.art} />
					</div>
					<div class="copy">
						<p class="kicker">Step {index + 1} of {CASHBACK_STEPS.length}</p>
						<h2 class="title">{step.title}</h2>
						<p class="text">{step.body}</p>
					</div>
				</section>
			{/each}
		</div>

		<footer class="footer">
			<div class="dots" role="tablist" aria-label="Steps">
				{#each CASHBACK_STEPS as step, index (step.key)}
					<button
						class="dot"
						class:on={index === current}
						type="button"
						role="tab"
						aria-selected={index === current}
						aria-label="Step {index + 1}: {step.title}"
						onclick={() => {
							goTo(index);
						}}
					></button>
				{/each}
			</div>
			<div class="actions">
				{#if current > 0}
					<Button
						variant="ghost"
						size="md"
						aria-label="Back"
						onclick={() => {
							goTo(current - 1);
						}}
					>
						<span class="back-text">Back</span>
						<span class="back-icon" aria-hidden="true"><Icon name="back" size={22} /></span>
					</Button>
				{:else}
					<span></span>
				{/if}
				<Button size="md" onclick={advance}>{current === LAST ? 'Got it' : 'Next'}</Button>
			</div>
		</footer>
	</div>
</Modal>

<style>
	.deck {
		position: relative;
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-height: 0;
	}
	.track {
		display: flex;
		flex: 1 1 auto;
		min-height: 0;
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}
	.slide {
		display: grid;
		flex: 0 0 100%;
		grid-template-columns: 1fr 1fr;
		box-sizing: border-box;
		min-width: 0;
		scroll-snap-align: start;
		scroll-snap-stop: always;
	}
	.art {
		display: grid;
		place-items: center;
		min-height: 460px;
		padding: 40px 32px 88px;
		background: var(--bg-sand);
	}
	.copy {
		display: flex;
		flex-direction: column;
		gap: 12px;
		justify-content: center;
		padding: 64px 48px 112px;
	}
	.kicker {
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 13px;
		font-weight: 500;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.title {
		margin: 0;
		font-family: var(--bg-serif);
		font-size: clamp(32px, 4vw, 42px);
		font-weight: 400;
		line-height: 1.05;
		letter-spacing: -0.03em;
		text-wrap: balance;
	}
	.text {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 17px;
		line-height: 1.5;
		text-wrap: pretty;
	}

	.footer {
		position: absolute;
		inset: auto 0 0 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		align-items: center;
		padding-block: 0 28px;
		pointer-events: none;
	}
	.footer > * {
		pointer-events: auto;
	}
	.dots {
		display: flex;
		justify-content: center;
	}
	.dot {
		display: grid;
		place-items: center;
		width: 24px;
		height: 32px;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: pointer;
	}
	.dot::before {
		width: 8px;
		height: 8px;
		border-radius: var(--bg-radius-pill);
		background: color-mix(in srgb, var(--bg-ink) 28%, transparent);
		content: '';
	}
	.dot.on::before {
		width: 22px;
		background: var(--bg-ink);
	}
	.dot:focus-visible {
		border-radius: var(--bg-radius-pill);
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.back-icon {
		display: none;
	}
	.actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-inline: 48px 40px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.dot::before {
			transition:
				width var(--motion-base) var(--ease-out),
				background-color var(--motion-fast) var(--ease-out);
		}
	}

	@media (max-width: 720px) {
		.slide {
			grid-template-columns: 1fr;
			grid-template-rows: minmax(180px, 40%) 1fr;
		}
		.art {
			min-height: 0;
			padding: 56px 24px 16px;
		}
		.art :global(.art) {
			max-height: 100%;
		}
		.copy {
			justify-content: flex-start;
			padding: 24px 20px 104px;
			overflow-y: auto;
		}
		.footer {
			grid-template-columns: auto auto 1fr;
			gap: 8px;
			padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
			border-top: 1px solid var(--bg-hairline);
			background: var(--bg-card);
		}
		.actions {
			display: contents;
		}
		.dots {
			grid-row: 1;
			grid-column: 2;
			justify-self: start;
		}
		.back-text {
			display: none;
		}
		.back-icon {
			display: flex;
		}
		.actions > :global(:first-child) {
			grid-row: 1;
			grid-column: 1;
			justify-self: start;
		}
		.actions > :global(:last-child) {
			grid-row: 1;
			grid-column: 3;
			justify-self: end;
		}
	}
</style>
