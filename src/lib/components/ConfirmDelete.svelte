<script lang="ts">
	import { Button, TextField } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import { passesGuard } from '#lib/ui/typedGuard.ts';

	interface Props {
		open: boolean;
		title: string;
		message: string;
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
	}

	let {
		open = $bindable(false),
		title,
		message,
		busy = false,
		error = '',
		onconfirm,
		fallbackLabel = '',
		onfallback,
		guard = '',
		typed = $bindable(''),
		confirmLabel = 'Delete',
		busyLabel = 'Deleting…',
		blocked = false
	}: Props = $props();

	const unlocked = $derived(passesGuard(typed, guard));
</script>

<Modal bind:open narrow small {title}>
	<div class="confirm">
		<p>{message}</p>
		{#if guard && !blocked}
			<TextField label={`Type ${guard} to confirm`} bind:value={typed} autocomplete="off" />
		{/if}
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<Button variant="danger" fullWidth disabled={busy || blocked || !unlocked} onclick={onconfirm}>
			{busy ? busyLabel : confirmLabel}
		</Button>
		{#if error && fallbackLabel && onfallback}
			<Button variant="danger" fullWidth disabled={busy} onclick={onfallback}>
				{fallbackLabel}
			</Button>
		{/if}
		<Button
			variant="secondary"
			fullWidth
			disabled={busy}
			onclick={() => {
				open = false;
			}}>Keep</Button
		>
	</div>
</Modal>

<style>
	.confirm {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-align: center;
		text-wrap: balance;
		white-space: pre-line;
	}
	.error {
		color: var(--bg-error);
	}
</style>
