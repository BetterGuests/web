<script lang="ts">
	import type { Snippet } from 'svelte';
	import CheckMark from './CheckMark.svelte';

	interface Props {
		checked?: boolean;
		disabled?: boolean;
		name?: string;
		onchange?: (checked: boolean) => void;
		children: Snippet;
	}

	let { checked = $bindable(false), disabled = false, name, onchange, children }: Props = $props();
</script>

<label class="bg-checkbox" class:disabled>
	<input type="checkbox" {name} {disabled} bind:checked onchange={() => onchange?.(checked)} />
	<span class="slot"><CheckMark {checked} /></span>
	<span class="text">{@render children()}</span>
</label>

<style>
	.bg-checkbox {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: 14px;
		color: var(--bg-ink-2);
		font-family: var(--bg-sans);
		font-size: 14px;
		line-height: 1.45;
		cursor: pointer;
	}
	.disabled {
		opacity: 0.35;
		cursor: default;
	}
	input {
		position: absolute;
		top: 0;
		left: 0;
		width: 24px;
		height: 24px;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}
	.slot {
		display: flex;
		flex: 0 0 auto;
		border-radius: 8px;
	}
	.bg-checkbox:hover input:not(:disabled) + .slot {
		--check-ring: 1;
		--check-ring-scale: 1.22;
	}
	input:focus-visible + .slot {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	input:active:not(:disabled) + .slot {
		transform: scale(0.9);
	}
	@media (prefers-reduced-motion: no-preference) {
		.slot {
			transition: transform 120ms var(--bg-hover-ease);
		}
	}
</style>
