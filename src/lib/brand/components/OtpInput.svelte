<script>
	import { onMount, untrack } from 'svelte';

	/**
	 * @typedef {Object} Props
	 * @property {string} [value]
	 * @property {number} [length]
	 * @property {string} [label]
	 * @property {string} [error]
	 * @property {boolean} [invalid]
	 * @property {boolean} [disabled]
	 * @property {boolean} [autofocus]
	 * @property {string} [name]
	 * @property {(code: string) => void} [onComplete]
	 * @property {(code: string) => void} [onchange]
	 */

	/** @type {Props} */
	let {
		value = $bindable(''),
		length = 6,
		label = 'Verification code',
		error,
		invalid = false,
		disabled = false,
		autofocus = false,
		name,
		onComplete,
		onchange
	} = $props();

	const id = $props.id();
	const messageId = `${id}-message`;
	const slots = $derived(Array.from({ length }, (_, index) => index));

	/** @type {HTMLInputElement[]} */
	let inputs = $state([]);
	let shakes = $state(0);
	let wasErrored = false;

	const errored = $derived(!!error || invalid);
	const complete = $derived(value.length === length && !errored);

	$effect(() => {
		const full = value.length === length;
		if (errored && (!wasErrored || full)) shakes = untrack(() => shakes) + 1;
		wasErrored = errored;
	});

	onMount(() => {
		if (autofocus) inputs[0]?.focus();
	});

	/** @param {string} raw */
	function digitsOf(raw) {
		return raw.replace(/\D/g, '');
	}

	/** @param {number} index */
	function focusBox(index) {
		const target = inputs[Math.max(0, Math.min(index, length - 1))];
		target?.focus();
		target?.select();
	}

	/** @param {string} next */
	function commit(next) {
		if (next === value) return;
		value = next;
		onchange?.(next);
		if (next.length === length) onComplete?.(next);
	}

	/**
	 * @param {number} index
	 * @param {string} raw
	 */
	function write(index, raw) {
		const clean = digitsOf(raw);
		if (!clean) return;
		const at = Math.min(index, value.length);
		const next = (value.slice(0, at) + clean + value.slice(at + clean.length)).slice(0, length);
		commit(next);
		focusBox(at + clean.length);
	}

	/** @param {number} index */
	function remove(index) {
		if (index < 0 || index >= value.length) return;
		commit(value.slice(0, index) + value.slice(index + 1));
		focusBox(index);
	}

	/**
	 * @param {number} index
	 * @param {Event & { currentTarget: HTMLInputElement }} event
	 */
	function handleInput(index, event) {
		const input = event.currentTarget;
		write(index, input.value);
		input.value = value[index] ?? '';
	}

	/**
	 * @param {number} index
	 * @param {KeyboardEvent} event
	 */
	function handleKeydown(index, event) {
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (event.key === 'Backspace') {
			event.preventDefault();
			remove(index < value.length ? index : index - 1);
		} else if (event.key === 'Delete') {
			event.preventDefault();
			remove(index);
		} else if (event.key === 'ArrowLeft') {
			event.preventDefault();
			focusBox(index - 1);
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			focusBox(index + 1);
		} else if (event.key === 'Home') {
			event.preventDefault();
			focusBox(0);
		} else if (event.key === 'End') {
			event.preventDefault();
			focusBox(length - 1);
		}
	}

	/** @param {ClipboardEvent} event */
	function handlePaste(event) {
		event.preventDefault();
		const clean = digitsOf(event.clipboardData?.getData('text') ?? '').slice(0, length);
		if (!clean) return;
		commit(clean);
		focusBox(clean.length);
	}

	/** @param {number} index */
	function handleFocus(index) {
		if (index > value.length) focusBox(value.length);
		else inputs[index]?.select();
	}
</script>

<div class="bg-otp" class:invalid={errored} class:disabled>
	<div
		class="boxes"
		class:complete
		class:shake-a={shakes > 0 && shakes % 2 === 1}
		class:shake-b={shakes > 0 && shakes % 2 === 0}
		role="group"
		aria-label={label}
		aria-describedby={error ? messageId : undefined}
	>
		{#each slots as index (index)}
			<input
				bind:this={inputs[index]}
				class="box"
				type="text"
				inputmode="numeric"
				pattern="[0-9]*"
				autocomplete="one-time-code"
				autocapitalize="off"
				autocorrect="off"
				spellcheck="false"
				enterkeyhint="done"
				value={value[index] ?? ''}
				data-filled={value[index] ? '' : undefined}
				{disabled}
				aria-label="{label}, digit {index + 1} of {length}"
				aria-invalid={error ? 'true' : undefined}
				oninput={(event) => handleInput(index, event)}
				onkeydown={(event) => handleKeydown(index, event)}
				onpaste={handlePaste}
				onfocus={() => handleFocus(index)}
			/>
		{/each}
	</div>
	{#if name}<input type="hidden" {name} {value} />{/if}
	{#if error}
		<p class="message" id={messageId} role="alert">{error}</p>
	{/if}
</div>

<style>
	.bg-otp {
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: 100%;
		font-family: var(--bg-sans);
	}
	.boxes {
		display: flex;
		gap: 8px;
		justify-content: center;
	}
	.box {
		flex: 1 1 0;
		min-width: 0;
		max-width: 56px;
		height: 62px;
		box-sizing: border-box;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-input);
		outline: 0;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font-family: var(--bg-serif);
		font-size: 28px;
		line-height: 1;
		text-align: center;
		caret-color: var(--bg-ink);
		font-variant-numeric: tabular-nums;
	}
	.box:focus {
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1.5px var(--bg-focus);
	}
	.invalid .box {
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
	}
	.box {
		transition:
			background-color var(--motion-fast) var(--ease-out),
			box-shadow var(--motion-fast) var(--ease-out);
	}
	@media (prefers-reduced-motion: no-preference) {
		.box[data-filled] {
			animation: bg-digit-pop var(--motion-fast) var(--ease-out);
		}
		.boxes.complete {
			animation: bg-code-settle var(--motion-base) var(--ease-out);
		}
		.boxes.shake-a {
			animation: bg-code-shake-a var(--motion-shake) cubic-bezier(0.36, 0.07, 0.19, 0.97);
		}
		.boxes.shake-b {
			animation: bg-code-shake-b var(--motion-shake) cubic-bezier(0.36, 0.07, 0.19, 0.97);
		}
	}
	.disabled {
		opacity: 0.35;
	}
	.message {
		margin: 0;
		color: var(--bg-error);
		font-size: 13px;
		line-height: 1.4;
		text-align: center;
	}
</style>
