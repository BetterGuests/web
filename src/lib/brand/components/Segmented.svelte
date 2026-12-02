<script lang="ts">
	interface Option {
		value: string;
		label: string;
		disabled?: boolean;
		count?: number;
	}

	interface Props {
		options: Option[];
		value: string;
		label: string;
		mode?: 'tabs' | 'radio';
		variant?: 'pill' | 'underline';
		id?: string;
		fullWidth?: boolean;
		controlsPanels?: boolean;
		onchange?: (value: string) => void;
	}

	let {
		options,
		value = $bindable(),
		label,
		mode = 'tabs',
		variant = 'pill',
		id: idProp,
		fullWidth = true,
		controlsPanels = false,
		onchange
	}: Props = $props();

	const generatedId = $props.id();
	const id = $derived(idProp ?? generatedId);
	const isTabs = $derived(mode === 'tabs');

	let buttons = $state<HTMLButtonElement[]>([]);
	let root = $state<HTMLDivElement>();
	let thumb = $state({ x: 0, width: 0, ready: false, animate: false });

	const selectedIndex = $derived(options.findIndex((option) => option.value === value));

	function measure() {
		if (options.length === 0) return;
		const button = buttons[selectedIndex];
		if (!button) return;
		const next = { x: button.offsetLeft, width: button.offsetWidth };
		if (next.x === thumb.x && next.width === thumb.width && thumb.ready) return;
		thumb = { ...next, ready: true, animate: thumb.ready };
	}

	$effect(() => {
		measure();
	});

	$effect(() => {
		if (!root) return;
		const observer = new ResizeObserver(measure);
		observer.observe(root);
		return () => {
			observer.disconnect();
		};
	});

	function select(optionValue: string) {
		if (optionValue === value) return;
		value = optionValue;
		onchange?.(optionValue);
	}

	function handleKeydown(index: number, event: KeyboardEvent) {
		const enabled = options.map((option, i) => (option.disabled ? -1 : i)).filter((i) => i >= 0);
		if (enabled.length === 0) return;
		const position = enabled.indexOf(index);
		let target: number | undefined;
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
		const targetOption = options[target];
		if (targetOption) select(targetOption.value);
	}

	const tabbable = $derived(
		options.some((option) => option.value === value && !option.disabled)
			? value
			: options.find((option) => !option.disabled)?.value
	);
</script>

<div
	bind:this={root}
	class="bg-segmented"
	class:full={fullWidth}
	class:underline={variant === 'underline'}
	class:has-thumb={thumb.ready}
	role={isTabs ? 'tablist' : 'radiogroup'}
	aria-label={label}
	style:--count={options.length}
>
	{#if thumb.ready && selectedIndex >= 0}
		<span
			class="thumb"
			class:animate={thumb.animate}
			aria-hidden="true"
			style:width="{thumb.width}px"
			style:translate="{thumb.x}px 0"
		></span>
	{/if}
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
			onclick={() => {
				select(option.value);
			}}
			onkeydown={(event) => {
				handleKeydown(index, event);
			}}
		>
			{option.label}
			{#if option.count}
				<span class="count" aria-label="{option.count} new">{option.count}</span>
			{/if}
		</button>
	{/each}
</div>

<style>
	.bg-segmented {
		position: relative;
		display: inline-grid;
		grid-template-columns: repeat(var(--count), minmax(min-content, 1fr));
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
	.thumb {
		position: absolute;
		top: 4px;
		bottom: 4px;
		left: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		pointer-events: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.thumb.animate {
			transition:
				translate var(--spring-smooth-time) var(--spring-smooth),
				width var(--spring-smooth-time) var(--spring-smooth);
		}
	}
	button {
		position: relative;
		height: 44px;
		margin: 0;
		padding: 0 14px;
		border: 0;
		text-align: center;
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
		color: var(--bg-on-primary);
	}
	.bg-segmented:not(.has-thumb) button.selected {
		background: var(--bg-primary);
	}
	button:focus-visible {
		outline: none;
	}
	.count {
		display: inline-grid;
		place-items: center;
		min-width: 18px;
		height: 18px;
		margin-left: 6px;
		padding: 0 5px;
		box-sizing: border-box;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-bubble-sent);
		color: var(--bg-bubble-sent-ink);
		font-size: 11px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		vertical-align: 1px;
	}
	.underline {
		gap: 0;
		padding: 0;
		border-radius: 0;
		box-shadow: inset 0 -1px 0 var(--bg-hairline);
	}
	.underline .thumb {
		top: auto;
		bottom: 0;
		height: 2px;
		border-radius: 0;
		background: var(--bg-ink);
	}
	.underline button {
		border-radius: 0;
		color: var(--bg-ink-2);
	}
	.underline button.selected,
	.underline:not(.has-thumb) button.selected {
		background: transparent;
		color: var(--bg-ink);
		font-weight: 600;
	}
	.underline:not(.has-thumb) button.selected {
		box-shadow: inset 0 -2px 0 var(--bg-ink);
	}
	.underline button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -4px;
	}
	button:disabled {
		opacity: 0.35;
		cursor: default;
	}
</style>
