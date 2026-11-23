<!--
	BetterGuests TextField (Svelte 5). Matches "Component — Field" on the design canvas:
	label inside the field, floating up once there's a value, clear button inside.
	Requires tokens.css and the Geist font loaded once at the app root.

	<TextField label="Email" type="email" autocomplete="email" bind:value={email} />
	<TextField label="Promo code" error="That code has expired" bind:value={code} />
	Other input attributes (autocomplete, inputmode, maxlength, onblur…) pass straight to the <input>.
-->
<script>
	/**
	 * @typedef {Object} Props
	 * @property {string} label Shown inside the field; floats up once there's a value or focus.
	 * @property {string} [value]
	 * @property {string} [type] Any text-like input type: text, email, password, tel, url, search, number.
	 * @property {string} [helper] Hint under the field. Replaced by `error` when set.
	 * @property {string} [error] Error message. Rust ring and text.
	 * @property {boolean} [required]
	 * @property {boolean} [disabled]
	 * @property {boolean} [readonly]
	 * @property {boolean} [clearable] Show the clear button when there's a value. Default true.
	 * @property {string} [name]
	 * @property {HTMLInputElement | null} [ref]
	 */

	/** @type {Props & Record<string, unknown>} */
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
	} = $props();

	const id = $props.id();
	const messageId = `${id}-message`;
	const message = $derived(error || helper);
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
					<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"
						><path d="M6 6l12 12M18 6L6 18" /></svg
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
		background: var(--bg-sunken);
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
		/* Text sits low in the box; the label floats above it. 16px stops iOS zooming on focus. */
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
	/* Float up when focused or filled. */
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
		.box,
		.label {
			transition: all var(--bg-hover-time) var(--bg-card-ease);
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
		padding: 0 8px;
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.reveal:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -4px;
		border-radius: var(--bg-radius-chip);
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
