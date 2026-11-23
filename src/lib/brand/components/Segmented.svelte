<script>
	/**
	 * @typedef {Object} Option
	 * @property {string} value
	 * @property {string} label
	 * @property {boolean} [disabled]
	 * @typedef {Object} Props
	 * @property {Option[]} options
	 * @property {string} value
	 * @property {string} label
	 * @property {'tabs' | 'radio'} [mode]
	 * @property {string} [id]
	 * @property {boolean} [fullWidth]
	 * @property {boolean} [controlsPanels]
	 * @property {(value: string) => void} [onchange]
	 */

	/** @type {Props} */
	let {
		options,
		value = $bindable(),
		label,
		mode = 'tabs',
		id: idProp,
		fullWidth = true,
		controlsPanels = false,
		onchange
	} = $props();

	const generatedId = $props.id();
	const id = $derived(idProp ?? generatedId);
	const isTabs = $derived(mode === 'tabs');

	/** @type {HTMLButtonElement[]} */
	let buttons = $state([]);

	/** @param {string} optionValue */
	function select(optionValue) {
		if (optionValue === value) return;
		value = optionValue;
		onchange?.(optionValue);
	}

	/**
	 * @param {number} index
	 * @param {KeyboardEvent} event
	 */
	function handleKeydown(index, event) {
		const enabled = options.map((option, i) => (option.disabled ? -1 : i)).filter((i) => i >= 0);
		if (enabled.length === 0) return;
		const position = enabled.indexOf(index);
		/** @type {number | undefined} */
		let target;
		if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
			target = enabled[(position + 1) % enabled.length];
		} else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
			target = enabled[(position - 1 + enabled.length) % enabled.length];
		} else if (event.key === 'Home') {
			target = enabled[0];
		} else if (event.key === 'End') {
			target = enabled[enabled.length - 1];
		}
		if (target === undefined) return;
		event.preventDefault();
		buttons[target]?.focus();
		select(options[target].value);
	}

	const tabbable = $derived(
		options.some((option) => option.value === value && !option.disabled)
			? value
			: options.find((option) => !option.disabled)?.value
	);
</script>

<div
	class="bg-segmented"
	class:full={fullWidth}
	role={isTabs ? 'tablist' : 'radiogroup'}
	aria-label={label}
	style:--count={options.length}
>
	{#each options as option, index (option.value)}
		{@const selected = option.value === value}
		<button
			bind:this={buttons[index]}
			type="button"
			id="{id}-{option.value}"
			role={isTabs ? 'tab' : 'radio'}
			aria-selected={isTabs ? selected : undefined}
			aria-checked={isTabs ? undefined : selected}
			aria-controls={isTabs && controlsPanels ? `${id}-panel-${option.value}` : undefined}
			tabindex={option.value === tabbable ? 0 : -1}
			disabled={option.disabled}
			class:selected
			onclick={() => select(option.value)}
			onkeydown={(event) => handleKeydown(index, event)}
		>
			{option.label}
		</button>
	{/each}
</div>

<style>
	.bg-segmented {
		display: inline-grid;
		grid-template-columns: repeat(var(--count), minmax(0, 1fr));
		gap: 4px;
		box-sizing: border-box;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		font-family: var(--bg-sans);
	}
	.full {
		display: grid;
		width: 100%;
	}
	button {
		height: 44px;
		margin: 0;
		padding: 0 16px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	@media (hover: hover) {
		button:not(.selected):not(:disabled):hover {
			background: var(--bg-sunken);
		}
	}
	button.selected {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	button:disabled {
		opacity: 0.35;
		cursor: default;
	}
</style>
