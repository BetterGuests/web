<script lang="ts" generics="T extends string">
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { popIn, popOut } from '#lib/ui/motion.ts';

	interface Option {
		value: T;
		label: string;
	}

	interface Props {
		options: readonly Option[];
		value: T;
		label: string;
		placeholder?: string;
		onchange?: (value: T) => void;
	}

	let { options, value = $bindable(), label, placeholder, onchange }: Props = $props();

	const listId = $props.id();
	let open = $state(false);
	let root = $state<HTMLElement>();
	let trigger = $state<HTMLButtonElement>();
	let list = $state<HTMLElement>();

	const current = $derived(
		options.find((option) => option.value === value) ?? (placeholder ? undefined : options[0])
	);

	function optionButtons(): HTMLElement[] {
		return list ? [...list.querySelectorAll<HTMLElement>('[role="option"]')] : [];
	}

	function focusOption(index: number) {
		const all = optionButtons();
		if (all.length === 0) return;
		all[(index + all.length) % all.length]?.focus();
	}

	async function openList() {
		open = true;
		await tick();
		list?.scrollIntoView({ block: 'nearest' });
		focusOption(
			Math.max(
				0,
				options.findIndex((option) => option.value === value)
			)
		);
	}

	function closeList(restoreFocus: boolean) {
		open = false;
		if (restoreFocus) trigger?.focus();
	}

	function choose(next: T) {
		const changed = next !== value;
		value = next;
		closeList(true);
		if (changed) onchange?.(next);
	}

	function toggle() {
		if (open) closeList(false);
		else void openList();
	}

	function handleTriggerKey(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			void openList();
		}
	}

	function handleListKey(event: KeyboardEvent) {
		const all = optionButtons();
		const focused = document.activeElement;
		const index = focused instanceof HTMLElement ? all.indexOf(focused) : -1;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			focusOption(index + 1);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			focusOption(index - 1);
		} else if (event.key === 'Home') {
			event.preventDefault();
			focusOption(0);
		} else if (event.key === 'End') {
			event.preventDefault();
			focusOption(-1);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			closeList(true);
		} else if (event.key === 'Tab') {
			closeList(false);
		}
	}

	function handleWindowPointer(event: PointerEvent) {
		if (!open) return;
		const target = event.target;
		if (root && target instanceof Node && !root.contains(target)) closeList(false);
	}
</script>

<svelte:window onpointerdown={handleWindowPointer} />

<div class="dropdown" bind:this={root}>
	<button
		bind:this={trigger}
		class="trigger"
		class:open
		type="button"
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-controls={listId}
		aria-label="{label}: {current?.label ?? placeholder}"
		onclick={toggle}
		onkeydown={handleTriggerKey}
	>
		<span class="current" class:placeholder={!current}>{current?.label ?? placeholder}</span>
		<span class="caret" aria-hidden="true"><Icon name="chevron" size={16} /></span>
	</button>
	{#if open}
		<div
			bind:this={list}
			id={listId}
			class="list"
			role="listbox"
			aria-label={label}
			tabindex="-1"
			onkeydown={handleListKey}
			in:popIn
			out:popOut
		>
			{#each options as option (option.value)}
				<button
					class="option"
					type="button"
					role="option"
					tabindex="-1"
					aria-selected={option.value === value}
					onclick={() => {
						choose(option.value);
					}}
				>
					<span class="option-label">{option.label}</span>
					{#if option.value === value}
						<span class="tick" aria-hidden="true"><Icon name="check" size={16} /></span>
					{/if}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.dropdown {
		position: relative;
	}
	.trigger {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		padding: 9px 12px;
		border: 1px solid var(--bg-field-line);
		border-radius: 10px;
		background: color-mix(in srgb, var(--bg-ground) 60%, transparent);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		text-align: left;
		cursor: pointer;
	}
	.trigger:hover {
		border-color: color-mix(in srgb, var(--bg-ink) 40%, transparent);
	}
	.trigger:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.current.placeholder {
		color: var(--bg-ink-3);
	}
	.caret {
		display: flex;
		color: var(--bg-ink-2);
		transform: rotate(90deg);
		transition: transform var(--motion-base, 200ms) ease;
	}
	.trigger.open .caret {
		transform: rotate(-90deg);
	}
	.list {
		position: absolute;
		top: calc(100% + 6px);
		right: 0;
		left: 0;
		z-index: 60;
		display: flex;
		flex-direction: column;
		max-height: min(320px, 50vh);
		padding: 6px 0;
		overflow-x: hidden;
		overflow-y: auto;
		border-radius: 12px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		outline: none;
	}
	.option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		padding: 10px 14px;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		text-align: left;
		cursor: pointer;
	}
	.option:hover,
	.option:focus-visible {
		background: var(--bg-sunken);
	}
	.option:focus-visible {
		outline: none;
	}
	.option[aria-selected='true'] .option-label {
		font-weight: 600;
	}
	.tick {
		display: flex;
		color: var(--bg-ink);
	}
</style>
