<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<
		HTMLInputAttributes,
		'value' | 'type' | 'required' | 'disabled' | 'readonly' | 'name'
	> {
		label: string;
		value?: string;
		type?: string;
		helper?: string;
		error?: string;
		required?: boolean;
		disabled?: boolean;
		readonly?: boolean;
		clearable?: boolean;
		name?: string;
		ref?: HTMLInputElement | null;
	}

	let {
		label,
		value = $bindable(''),
		type = 'text',
		helper,
		error,
		required = false,
		disabled = false,
		readonly = false,
		clearable = true,
		name,
		ref = $bindable(null),
		...rest
	}: Props = $props();

	const id = $props.id();
	const messageId = `${id}-message`;
	const message = $derived(error === undefined || error === '' ? helper : error);
	let revealed = $state(false);
	const isPassword = $derived(type === 'password');
	const inputType = $derived(isPassword && revealed ? 'text' : type);
	const showClear = $derived(clearable && !isPassword && !!value && !disabled && !readonly);

	function clear() {
		value = '';
		ref?.focus();
	}
</script>

<div class="bg-field" class:invalid={!!error} class:disabled class:filled={!!value}>
	<div class="box">
		<input
			{...rest}
			bind:this={ref}
			bind:value
			{id}
			type={inputType}
			{name}
			{required}
			{disabled}
			{readonly}
			placeholder=" "
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={message ? messageId : undefined}
		/>
		<label class="label" for={id}>
			{label}{#if required}<span class="sr-only"> (required)</span>{/if}
		</label>

		{#if isPassword}
			<button
				type="button"
				class="reveal"
				{disabled}
				aria-pressed={revealed}
				aria-controls={id}
				onclick={() => (revealed = !revealed)}
			>
				{revealed ? 'Hide' : 'Show'}
			</button>
		{:else if showClear}
			<button type="button" class="clear" aria-label="Clear {label.toLowerCase()}" onclick={clear}>
				<span class="clear-dot">
					<svg
						width="10"
						height="10"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="3.4"
						stroke-linecap="round"
						aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg
					>
				</span>
			</button>
		{/if}
	</div>

	{#if message}
		<p class="message" id={messageId} role={error ? 'alert' : undefined}>{message}</p>
	{/if}
</div>

<style>
	.bg-field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		width: 100%;
		font-family: var(--bg-sans);
		color: var(--bg-ink);
	}

	.box {
		position: relative;
		height: 62px;
		box-sizing: border-box;
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		box-shadow: inset 0 0 0 1px var(--bg-field-line);
		cursor: text;
	}
	.box:focus-within,
	.invalid .box {
		background: var(--bg-card);
	}
	.box:focus-within {
		box-shadow: inset 0 0 0 1.5px var(--bg-focus);
	}
	.invalid .box {
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
	}

	input {
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 26px 52px 0 16px;
		border: 0;
		border-radius: inherit;
		outline: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}

	.label {
		position: absolute;
		top: 50%;
		left: 16px;
		translate: 0 -50%;
		color: var(--bg-ink-3);
		font-size: 16px;
		white-space: nowrap;
		pointer-events: none;
		transform-origin: left center;
	}
	.box:focus-within .label,
	input:not(:placeholder-shown) + .label {
		top: 11px;
		translate: 0 0;
		font-size: 12px;
	}
	.invalid .label {
		color: var(--bg-error);
	}

	@media (prefers-reduced-motion: no-preference) {
		.box {
			transition:
				background-color var(--bg-hover-time) var(--bg-card-ease),
				box-shadow var(--bg-hover-time) var(--bg-card-ease);
		}
		.label {
			transition:
				top var(--bg-hover-time) var(--bg-card-ease),
				translate var(--bg-hover-time) var(--bg-card-ease),
				font-size var(--bg-hover-time) var(--bg-card-ease),
				color var(--bg-hover-time) var(--bg-card-ease);
		}
	}

	.clear,
	.reveal {
		position: absolute;
		top: 50%;
		right: 4px;
		translate: 0 -50%;
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.clear-dot {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.clear:hover .clear-dot {
		background: var(--bg-clear-hover);
	}
	.clear:focus-visible {
		outline: 0;
	}
	.clear:focus-visible .clear-dot {
		box-shadow: 0 0 0 2px var(--bg-focus);
	}
	.reveal {
		right: 8px;
		height: 32px;
		padding: 0 12px;
		border-radius: var(--bg-radius-pill);
		color: var(--bg-ink-2);
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.reveal:hover:not(:disabled) {
		background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
		color: var(--bg-ink);
	}
	.reveal:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -4px;
		border-radius: var(--bg-radius-chip);
		corner-shape: var(--bg-corner);
	}

	.message {
		margin: 0;
		padding-left: 16px;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.4;
	}
	.invalid .message {
		color: var(--bg-error);
	}

	.disabled {
		opacity: 0.35;
	}
	.disabled .box {
		cursor: default;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
</style>
