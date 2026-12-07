<script lang="ts">
	import type { Snippet } from 'svelte';
	import OtterMotion from '#lib/brand/components/OtterMotion.svelte';
	import type { OnboardingStep } from '#lib/onboarding/hostJoin.ts';
	import Logo from '#lib/components/Logo.svelte';
	import OnboardingSprites from '#lib/components/OnboardingSprites.svelte';
	import OnboardingStepper from '#lib/components/OnboardingStepper.svelte';

	interface Props {
		current: OnboardingStep['id'];
		children: Snippet;
	}

	let { current, children }: Props = $props();

	const OTTERS = { join: 'wave', import: 'surf', list: 'jump', card: 'point' } as const;
</script>

<div class="page">
	<OnboardingSprites />
	<header class="top"><Logo /></header>
	<div class="stage">
		<div class="column">
			<div class="steps"><OnboardingStepper {current} /></div>
			<main class="main">
				<div class="otter"><OtterMotion motion={OTTERS[current]} size="128px" /></div>
				{@render children()}
			</main>
		</div>
	</div>
</div>

<style>
	.page {
		position: relative;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
		padding: 0 var(--bg-page-x);
		overflow-x: clip;
		box-sizing: border-box;
	}
	.top {
		display: flex;
		flex: none;
		align-items: center;
		height: 72px;
	}
	.stage {
		display: flex;
		flex: 1;
		flex-direction: column;
		padding-bottom: 128px;
	}
	@media (min-width: 900px) {
		.stage {
			padding-bottom: 72px;
		}
	}
	.column {
		width: 100%;
		margin: auto;
		padding-block: 8px;
	}
	.steps {
		max-width: 720px;
		margin: 0 auto;
	}
	.main {
		display: flex;
		flex-direction: column;
		gap: 20px;
		max-width: 560px;
		margin: 32px auto 0;
	}
	.otter {
		align-self: flex-start;
		margin-bottom: -12px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.main > :global(:not(dialog)) {
			animation: rise 620ms
				linear(0, 0.36 12%, 0.74 24%, 0.97 36%, 1.06 48%, 1.05 58%, 1.01 72%, 0.995 84%, 1)
				backwards;
		}
		.main > :global(:nth-child(2)) {
			animation-delay: 70ms;
		}
		.main > :global(:nth-child(3)) {
			animation-delay: 140ms;
		}
		.main > :global(:nth-child(4)) {
			animation-delay: 210ms;
		}
		.main > :global(:nth-child(n + 5)) {
			animation-delay: 280ms;
		}
	}
	@keyframes -global-rise {
		from {
			opacity: 0;
			translate: 0 22px;
		}
	}
</style>
