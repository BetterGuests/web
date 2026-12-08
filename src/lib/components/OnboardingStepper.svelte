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
		isolation: isolate;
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
	.step.done::after,
	.step.active::after {
		content: '';
		position: absolute;
		top: 15px;
		right: 50%;
		width: 100%;
		height: 2px;
		background: var(--bg-ink);
		transform-origin: left;
	}
	.step:first-child::before,
	.step:first-child::after {
		display: none;
	}
	.dot {
		position: relative;
		z-index: 1;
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
	.active .dot::after {
		content: '';
		position: absolute;
		inset: -6px;
		border: 2px solid var(--bg-accent);
		border-radius: 50%;
		opacity: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.step.done::after,
		.step.active::after {
			animation: fill 520ms 120ms cubic-bezier(0.6, 0, 0.2, 1) backwards;
		}
		.active .dot {
			animation: boop 640ms 520ms linear(0, 0.5 14%, 1.08 32%, 1.12 42%, 0.98 62%, 1.01 80%, 1);
		}
		.active .dot::after {
			animation: ring 2.4s 900ms ease-out 3;
		}
	}
	@keyframes fill {
		from {
			scale: 0 1;
		}
	}
	@keyframes boop {
		from {
			scale: 0.7;
		}
	}
	@keyframes ring {
		from {
			opacity: 0.8;
			scale: 0.8;
		}
		60%,
		to {
			opacity: 0;
			scale: 1.35;
		}
	}
</style>
