<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { Button, TextField } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import { passesGuard } from '#lib/ui/typedGuard.ts';
	import type { Snippet } from 'svelte';

	interface Props {
		open: boolean;
		title: string;
		message?: string;
		busy?: boolean;
		error?: string;
		onconfirm: () => void;
		fallbackLabel?: string;
		onfallback?: () => void;
		guard?: string;
		typed?: string;
		confirmLabel?: string;
		busyLabel?: string;
		blocked?: boolean;
		cancelLabel?: string;
		hideConfirm?: boolean;
		onclose?: () => void;
		children?: Snippet;
	}

	let {
		open = $bindable(false),
		title,
		message = '',
		busy = false,
		error = '',
		onconfirm,
		fallbackLabel = '',
		onfallback,
		guard = '',
		typed = $bindable(''),
		confirmLabel = 'Delete',
		busyLabel = 'Deleting…',
		blocked = false,
		cancelLabel = 'Cancel',
		hideConfirm = false,
		onclose,
		children
	}: Props = $props();

	const unlocked = $derived(passesGuard(typed, guard));
</script>

<Modal bind:open narrow confirm {title} {onclose}>
	<div class="confirm-body">
		{#if message}<p>{message}</p>{/if}
		{@render children?.()}
		{#if guard && !blocked}
			<TextField label={`Type ${guard} to confirm`} bind:value={typed} autocomplete="off" />
		{/if}
		<ErrorToast message={error} />
		<div class="actions">
			<Button
				variant="deny"
				size="md"
				disabled={busy}
				onclick={() => {
					open = false;
				}}>{cancelLabel}</Button
			>
			{#if error && fallbackLabel && onfallback}
				<Button variant="dangerSoft" size="md" disabled={busy} onclick={onfallback}>
					{fallbackLabel}
				</Button>
			{/if}
			{#if !hideConfirm}
				<Button
					variant="dangerSoft"
					size="md"
					disabled={busy || blocked || !unlocked}
					onclick={onconfirm}
				>
					{busy ? busyLabel : confirmLabel}
				</Button>
			{/if}
		</div>
	</div>
</Modal>

<style>
	.confirm-body {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
		white-space: pre-line;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 10px;
		margin-top: 4px;
	}
	.actions :global(.bg-button) {
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
	}
</style>
