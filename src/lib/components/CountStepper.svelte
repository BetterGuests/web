<script lang="ts">
	import { stepAmount, type Limits } from '#lib/stays/stepper.ts';

	interface Props {
		label: string;
		limits: Limits;
		value: string;
		error?: string;
	}

	let { label, limits, value = $bindable(), error }: Props = $props();

	const id = $props.id();
</script>

<div
	class="stepper"
	data-invalid={error ? '' : undefined}
	role="group"
	aria-labelledby={`${id}-label`}
	aria-describedby={error ? `${id}-error` : undefined}
>
	<span class="label" id={`${id}-label`}>{label}</span>
	<div class="controls">
		<button
			type="button"
			aria-label={`Fewer: ${label}`}
			disabled={Number(value) <= limits.min}
			onclick={() => (value = stepAmount(value, -1, limits))}>−</button
		>
		<output aria-live="polite">
			{#key value}<span class="value">{value}</span>{/key}
		</output>
		<button
			type="button"
			aria-label={`More: ${label}`}
			disabled={Number(value) >= limits.max}
			onclick={() => (value = stepAmount(value, 1, limits))}>+</button
		>
	</div>
	{#if error}<p id={`${id}-error`} role="alert">{error}</p>{/if}
</div>

<style>
	.stepper {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
	}
	.label {
		font-size: 15px;
		font-weight: 500;
	}
	.controls {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 6px;
	}
	button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 22px;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.35;
		cursor: default;
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	output {
		font-size: 20px;
		font-variant-numeric: tabular-nums;
	}
	.value {
		display: inline-block;
	}
	p {
		margin: 0;
		color: var(--bg-error);
		font-size: 13px;
	}
	@media (prefers-reduced-motion: no-preference) {
		button {
			transition: scale var(--spring-bouncy-time) var(--spring-bouncy);
		}
		button:active:not(:disabled) {
			scale: 0.88;
			transition-duration: 80ms;
		}
		.value {
			animation: count-pop var(--spring-bouncy-time) var(--spring-bouncy);
		}
	}
	@keyframes count-pop {
		from {
			scale: 0.6;
		}
	}
</style>
