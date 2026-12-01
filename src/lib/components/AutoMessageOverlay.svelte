<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { untrack } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { Button } from '#lib/brand/index.ts';
	import AutoMessageForm from '#lib/components/AutoMessageForm.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import type { Coverage } from '#lib/stays/autoMessageCoverage.ts';
	import {
		hasChanges,
		isComplete,
		type AutoMessageDraft,
		type FillValues
	} from '#lib/stays/autoMessages.ts';

	interface Editing {
		key: string;
		id?: string;
		draft: AutoMessageDraft;
	}

	interface Props {
		editing: Editing | null;
		preview: FillValues;
		coverage?: Coverage;
		saving: boolean;
		problem: string;
		onsave: () => void;
		ondelete: () => void;
		onclose: () => void;
	}

	let { editing, preview, coverage, saving, problem, onsave, ondelete, onclose }: Props = $props();

	const formId = $props.id();

	let open = $state(false);
	let shown = $state<Editing | null>(null);
	let original = $state.raw<AutoMessageDraft | null>(null);
	let asking = $state(false);

	const dirty = $derived(Boolean(shown && original && hasChanges(original, shown.draft)));
	const complete = $derived(Boolean(shown && isComplete(shown.draft)));

	$effect.pre(() => {
		const next = editing;
		untrack(() => {
			if (next) {
				shown = next;
				original = $state.snapshot(next.draft);
				asking = false;
			}
			open = next !== null;
		});
	});

	function canClose(): boolean {
		if (saving) return false;
		if (!dirty) return true;
		asking = true;
		return false;
	}

	function dismiss() {
		open = false;
		onclose();
	}

	function cancel() {
		if (canClose()) dismiss();
	}

	function save() {
		if (complete && !saving) onsave();
	}

	beforeNavigate((navigation) => {
		if (!open) return;
		if (!dirty) {
			dismiss();
			return;
		}
		navigation.cancel();
		if (!navigation.willUnload) asking = true;
	});
</script>

<Modal bind:open title={shown?.id ? 'Edit message' : 'New message'} {canClose} {onclose}>
	{#if shown}
		{#key shown}
			<AutoMessageForm id={formId} bind:draft={shown.draft} {preview} {coverage} onsubmit={save} />
		{/key}
	{/if}
	{#snippet footer()}
		<ErrorToast message={problem} />
		<div class="actions">
			{#if shown?.id}
				<span class="delete">
					<Button variant="danger" size="md" disabled={saving} onclick={ondelete}>Delete</Button>
				</span>
			{/if}
			<Button variant="ghost" size="md" disabled={saving} onclick={cancel}>Cancel</Button>
			<Button type="submit" form={formId} size="md" loading={saving} disabled={!complete}>
				Save
			</Button>
		</div>
	{/snippet}
</Modal>

<ConfirmDelete
	bind:open={asking}
	title="Discard your changes?"
	message="Your edits will be lost."
	confirmLabel="Discard"
	cancelLabel="Keep editing"
	onconfirm={() => {
		asking = false;
		dismiss();
	}}
/>

<style>
	.actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
	}
	.delete {
		margin-right: auto;
	}
</style>
