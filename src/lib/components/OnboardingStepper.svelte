<script lang="ts">
	import { ONBOARDING_STEPS, type OnboardingStep } from '#lib/onboarding/hostJoin.ts';

	interface Props {
		current: OnboardingStep['id'];
	}

	let { current }: Props = $props();

	const currentIndex = $derived(ONBOARDING_STEPS.findIndex((step) => step.id === current));
</script>

<ol class="stepper" aria-label="Host setup progress">
	{#each ONBOARDING_STEPS as step, index (step.id)}
		<li
			class="step"
			class:active={index === currentIndex}
			class:done={index < currentIndex}
			aria-current={index === currentIndex ? 'step' : undefined}
		>
			<span class="dot">{index + 1}</span>
			<span class="label">{step.label}</span>
		</li>
	{/each}
</ol>

<style>
	.stepper {
		display: flex;
		justify-content: space-between;
		margin: 0;
		padding: 0;
		list-style: none;
		width: 100%;
	}
	.step {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}
	.step::before {
		content: '';
		position: absolute;
		top: 15px;
		right: 50%;
		width: 100%;
		height: 2px;
		background: var(--bg-ink);
		opacity: 0.25;
	}
	.step:first-child::before {
		display: none;
	}
	.step.done::before,
	.step.active::before {
		opacity: 1;
	}
	.dot {
		position: relative;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: var(--bg-card);
		border: 2px solid var(--bg-ink);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 600;
	}
	.done .dot {
		background: var(--bg-ink);
		color: var(--bg-on-primary);
	}
	.active .dot {
		background: var(--bg-accent);
		border-color: var(--bg-accent);
		color: var(--bg-on-primary);
	}
	.label {
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.2;
	}
	.active .label {
		color: var(--bg-ink);
		font-weight: 600;
	}
</style>
