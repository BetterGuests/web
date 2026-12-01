<script lang="ts">
	import { Button, moneyRainInside, prefersReducedMotion } from '#lib/brand/index.ts';
	import ChoreTicks from '#lib/components/ChoreTicks.svelte';
	import GuideArt from '#lib/components/GuideArt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { GUIDES } from '#lib/content/guides.ts';
	import { closeHowItWorks, howItWorks } from '#lib/content/howItWorks.svelte.ts';
	import { playCashSound, readyCashSound } from '#lib/ui/cashSound.ts';

	const SWIPE_PX = 40;
	const RAIN_DELAY_MS = 250;

	const guide = $derived(GUIDES[howItWorks.guide]);
	const steps = $derived(guide.steps);
	const last = $derived(steps.length - 1);
	const hasList = $derived(steps.some((step) => step.art === 'tasks'));

	let current = $state(0);
	let swipeStart: number | null = null;
	let artFrame = $state<HTMLDivElement>();
	const paying = $derived(howItWorks.isOpen && steps[current]?.art === 'refund');

	$effect(() => {
		const host = artFrame;
		if (!paying || !host || prefersReducedMotion()) return;
		let stopRain: (() => void) | undefined;
		const timer = setTimeout(() => {
			void playCashSound();
			stopRain = moneyRainInside(host, () => undefined);
		}, RAIN_DELAY_MS);
		return () => {
			clearTimeout(timer);
			stopRain?.();
		};
	});

	$effect(() => {
		if (howItWorks.isOpen) current = 0;
	});

	function stateOf(index: number) {
		if (index === current) return 'current';
		return index < current ? 'before' : 'after';
	}

	function goTo(index: number) {
		current = Math.min(last, Math.max(0, index));
	}

	function startSwipe(event: PointerEvent) {
		const target = event.target;
		const onControl = target instanceof Element && target.closest('button') !== null;
		swipeStart = onControl ? null : event.clientX;
	}

	function endSwipe(event: PointerEvent) {
		if (swipeStart === null) return;
		const delta = event.clientX - swipeStart;
		swipeStart = null;
		if (Math.abs(delta) < SWIPE_PX) return;
		goTo(current + (delta < 0 ? 1 : -1));
	}

	function advance() {
		if (howItWorks.guide === 'cashback') readyCashSound();
		if (current === last) closeHowItWorks();
		else goTo(current + 1);
	}

	function handleKey(event: KeyboardEvent) {
		if (!howItWorks.isOpen) return;
		if (event.key === 'ArrowRight') goTo(current + 1);
		else if (event.key === 'ArrowLeft') goTo(current - 1);
	}
</script>

<svelte:window onkeydown={handleKey} />

<Modal bare title={guide.title} bind:open={howItWorks.isOpen} onclose={closeHowItWorks}>
	<div
		class="deck"
		class:listed={hasList}
		class:medium={howItWorks.guide === 'cashback'}
		role="presentation"
		onpointerdown={startSwipe}
		onpointerup={endSwipe}
	>
		<div class="art-frame" aria-hidden="true" bind:this={artFrame}>
			{#each steps as step, index (step.key)}
				<div class="art" class:list={step.art === 'tasks'} data-state={stateOf(index)}>
					{#if step.art === 'tasks'}
						<ChoreTicks active={howItWorks.isOpen && index === current} />
					{:else}
						<GuideArt name={step.art} />
					{/if}
				</div>
			{/each}
		</div>
		<div class="stage">
			{#each steps as step, index (step.key)}
				<section
					class="slide"
					data-state={stateOf(index)}
					inert={index !== current}
					aria-roledescription="slide"
					aria-label="{index + 1} of {steps.length}"
				>
					<div class="copy">
						<p class="kicker">Step {index + 1} of {steps.length}</p>
						<h2 class="bg-popup-headline">{step.title}</h2>
						<p class="text">{step.body}</p>
					</div>
				</section>
			{/each}
		</div>

		<footer class="footer">
			<div class="dots" role="tablist" aria-label="Steps">
				{#each steps as step, index (step.key)}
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
				<Button variant="leather" size="md" onclick={advance}
					>{current === last ? 'Got it' : 'Next'}</Button
				>
			</div>
		</footer>
	</div>
</Modal>

<style>
	.deck {
		position: relative;
		touch-action: pan-y;
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-height: 0;
	}
	.stage {
		position: relative;
		flex: 1 1 auto;
		min-height: 520px;
	}
	.art-frame {
		position: absolute;
		inset: 0 50% 0 0;
		overflow: hidden;
		background: var(--bg-sand);
		pointer-events: none;
	}
	.art {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		box-sizing: border-box;
		padding: 72px 32px;
		opacity: 0;
	}
	.art.list {
		padding-block: 16px;
	}
	.art[data-state='current'] {
		opacity: 1;
	}
	.slide {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		opacity: 0;
	}
	.slide[data-state='current'] {
		opacity: 1;
	}
	@media (prefers-reduced-motion: no-preference) {
		.art {
			transition:
				opacity 360ms linear,
				transform 360ms linear;
		}
		.art[data-state='before'] {
			transform: translate3d(-56px, 0, 0);
		}
		.art[data-state='after'] {
			transform: translate3d(56px, 0, 0);
		}
		.slide {
			transition: opacity 360ms ease-out;
		}
	}
	.copy {
		display: flex;
		flex-direction: column;
		gap: 12px;
		justify-content: center;
		grid-column: 2;
		padding: 72px 48px;
	}
	.kicker {
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 13px;
		font-weight: 500;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.text {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 17px;
		line-height: 1.5;
		text-wrap: pretty;
	}

	.medium .copy > * {
		font-weight: 500;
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
		.art-frame {
			inset: 0 0 auto 0;
			height: max(180px, 40%);
		}
		.art {
			padding: 56px 24px 16px;
		}
		.art :global(.art) {
			max-height: 100%;
		}
		.art.list {
			padding: 72px 16px 16px;
		}
		.listed .art-frame {
			height: min(420px, 56%);
		}
		.listed .slide {
			grid-template-rows: min(420px, 56%) 1fr;
		}
		.stage {
			min-height: 0;
		}
		.slide {
			grid-template-columns: 1fr;
			grid-template-rows: max(180px, 40%) 1fr;
		}
		.copy {
			grid-column: 1;
			grid-row: 2;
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
