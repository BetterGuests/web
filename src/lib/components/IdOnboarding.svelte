<script lang="ts">
	import { fly } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { Button, Checkbox, prefersReducedMotion } from '#lib/brand/index.ts';
	import GuideArt from '#lib/components/GuideArt.svelte';
	import { BIOMETRIC_CONSENT_TEXT } from '#lib/content/biometricConsent.ts';
	import { readOnboardingSeen, saveOnboardingSeen } from '#lib/auth/idOnboarding.ts';
	import { idCheckPages, type IdCheckPurpose } from '#lib/content/idCheck.ts';

	const SLIDE_PX = 32;
	const SLIDE_MS = 240;

	interface Props {
		purpose?: IdCheckPurpose;
		consented?: boolean;
		busy?: boolean;
		startLabel: string;
		onstart: () => void;
	}

	let {
		purpose = 'earn',
		consented = $bindable(false),
		busy = false,
		startLabel,
		onstart
	}: Props = $props();

	const pages = $derived(idCheckPages(purpose));
	const last = $derived(pages.length - 1);
	const slideMs = prefersReducedMotion() ? 0 : SLIDE_MS;

	let index = $state(0);
	let tour = $state(!readOnboardingSeen());
	let direction = $state(1);

	const page = $derived(pages[index] ?? pages[0]);

	function begin() {
		saveOnboardingSeen();
		onstart();
	}

	function replayTour() {
		index = 0;
		direction = 1;
		tour = true;
	}

	function go(step: number) {
		direction = step;
		index = Math.min(last, Math.max(0, index + step));
	}
</script>

{#snippet consent(hidden: boolean)}
	<div class="consent" class:hidden inert={hidden}>
		<Checkbox bind:checked={consented}>
			{BIOMETRIC_CONSENT_TEXT}
			<a href={resolve('/[slug]', { slug: 'identity-verification' })} target="_blank" rel="noopener"
				>Read the notice</a
			>
		</Checkbox>
	</div>
{/snippet}

<div class="onboarding">
	{#if tour}
		{#key index}
			<section class="page" in:fly={{ x: direction * SLIDE_PX, duration: slideMs }}>
				<div class="art"><GuideArt name={page.art} /></div>
				<h2 class="serif">{page.title}</h2>
				<p class="body">{page.body}</p>
			</section>
		{/key}

		<div class="dots" role="img" aria-label="Step {index + 1} of {pages.length}">
			{#each pages as item, position (item.key)}
				<span class="dot" class:active={position === index}></span>
			{/each}
		</div>

		{@render consent(index !== last)}

		<div class="actions">
			{#if index > 0}
				<div class="back">
					<Button
						variant="secondary"
						onclick={() => {
							go(-1);
						}}>Back</Button
					>
				</div>
			{/if}
			<div class="primary">
				{#if index === last}
					<Button fullWidth loading={busy} disabled={!consented} onclick={begin}
						>{startLabel}</Button
					>
				{:else}
					<Button
						fullWidth
						onclick={() => {
							go(1);
						}}>Next</Button
					>
				{/if}
			</div>
		</div>
	{:else}
		<section class="page compact">
			<div class="art"><GuideArt name="id" /></div>
			<h2 class="serif">{pages[0].title}</h2>
			<p class="body">{pages[0].body}</p>
		</section>

		{@render consent(false)}

		<div class="actions">
			<div class="back">
				<Button variant="secondary" onclick={replayTour}>How it works</Button>
			</div>
			<div class="primary">
				<Button fullWidth loading={busy} disabled={!consented} onclick={begin}>{startLabel}</Button>
			</div>
		</div>
	{/if}
</div>

<style>
	.onboarding {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.page {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-height: 360px;
	}
	.art {
		align-self: center;
		width: 100%;
		max-width: 240px;
	}
	.serif {
		margin: 4px 0 0;
		font-family: var(--bg-sans);
		font-size: 34px;
		font-weight: 500;
		line-height: 1;
		letter-spacing: -0.06em;
	}
	.consent.hidden {
		visibility: hidden;
	}
	.actions {
		display: flex;
		gap: 12px;
	}
	.back {
		flex: 0 0 auto;
	}
	.primary {
		flex: 1 1 0;
		min-width: 0;
	}
	.body {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.page.compact {
		min-height: 0;
	}
	.dots {
		display: flex;
		gap: 6px;
		justify-content: center;
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink-3);
		opacity: 0.45;
	}
	.dot.active {
		width: 22px;
		background: var(--bg-ink);
		opacity: 1;
	}
	@media (prefers-reduced-motion: no-preference) {
		.dot {
			transition:
				width 200ms var(--bg-card-ease),
				opacity var(--bg-hover-time) var(--bg-hover-ease);
		}
	}
	.onboarding :global(a) {
		color: inherit;
		text-underline-offset: 3px;
	}
</style>
