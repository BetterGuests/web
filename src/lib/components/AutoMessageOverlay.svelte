<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { Button } from '#lib/brand/index.ts';
	import AutoMessageForm from '#lib/components/AutoMessageForm.svelte';
	import Modal from '#lib/components/Modal.svelte';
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
		saving: boolean;
		problem: string;
		onsave: () => void;
		ondelete: () => void;
		onclose: () => void;
	}

	let { editing, preview, saving, problem, onsave, ondelete, onclose }: Props = $props();

	const formId = $props.id();

	let open = $state(false);
	let shown = $state<Editing | null>(null);
	let original = $state.raw<AutoMessageDraft | null>(null);
	let asking = $state(false);
	let keepButton = $state<HTMLElement>();
	let returnTo: HTMLElement | null = null;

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

	async function askToDiscard() {
		if (document.activeElement instanceof HTMLElement && !asking) {
			returnTo = document.activeElement;
		}
		asking = true;
		await tick();
		keepButton?.querySelector('button')?.focus();
	}

	function keepEditing() {
		asking = false;
		returnTo?.focus();
	}

	function canClose(): boolean {
		if (saving) return false;
		if (!dirty) return true;
		void askToDiscard();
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

	function handleKey(event: KeyboardEvent) {
		if (!asking || event.key !== 'Escape') return;
		event.preventDefault();
		keepEditing();
	}

	beforeNavigate((navigation) => {
		if (!open) return;
		if (!dirty) {
			dismiss();
			return;
		}
		navigation.cancel();
		if (!navigation.willUnload) void askToDiscard();
	});
</script>

<Modal bind:open title={shown?.id ? 'Edit message' : 'New message'} {canClose} {onclose}>
	{#if shown}
		{#key shown}
			<AutoMessageForm id={formId} bind:draft={shown.draft} {preview} onsubmit={save} />
		{/key}
	{/if}
	{#snippet footer()}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div onkeydown={handleKey}>
			{#if asking}
				<div class="ask" role="group" aria-labelledby="{formId}-ask">
					<p id="{formId}-ask" role="alert">Discard your changes?</p>
					<div class="actions">
						<span bind:this={keepButton}>
							<Button variant="secondary" size="md" onclick={keepEditing}>Keep editing</Button>
						</span>
						<Button variant="danger" size="md" onclick={dismiss}>Discard</Button>
					</div>
				</div>
			{:else}
				{#if problem}<p class="problem" role="alert">{problem}</p>{/if}
				<div class="actions">
					{#if shown?.id}
						<span class="delete">
							<Button variant="danger" size="md" disabled={saving} onclick={ondelete}>Delete</Button
							>
						</span>
					{/if}
					<Button variant="ghost" size="md" disabled={saving} onclick={cancel}>Cancel</Button>
					<Button type="submit" form={formId} size="md" loading={saving} disabled={!complete}>
						Save
					</Button>
				</div>
			{/if}
		</div>
	{/snippet}
</Modal>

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
	.ask {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 16px;
	}
	.ask .actions {
		margin-left: auto;
	}
	p {
		margin: 0;
		font-size: 15px;
	}
	.problem {
		margin-bottom: 8px;
		color: var(--bg-error);
		font-size: 14px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.ask {
			animation: bg-row-in var(--motion-base) var(--ease-out);
		}
	}
</style>
