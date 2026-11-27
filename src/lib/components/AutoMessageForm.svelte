<script lang="ts">
	import { tick } from 'svelte';
	import { Button, TextField, Toggle } from '#lib/brand/index.ts';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import {
		FILL_INS,
		MAX_AUTO_MESSAGE_BODY,
		MAX_AUTO_MESSAGE_NAME,
		TRIGGER_OPTIONS,
		fillIn,
		insertAt,
		usesArrivalDetails,
		type AutoMessageDraft,
		type FillValues
	} from '#lib/stays/autoMessages.ts';

	interface Props {
		draft: AutoMessageDraft;
		preview: FillValues;
		saved: boolean;
		saving: boolean;
		onsave: () => void;
		ondelete: () => void;
		oncancel: () => void;
	}

	let { draft = $bindable(), preview, saved, saving, onsave, ondelete, oncancel }: Props = $props();

	let field = $state<HTMLTextAreaElement>();

	const forcedPrivate = $derived(usesArrivalDetails(draft.body));
	const filled = $derived(fillIn(draft.body, preview));
	const complete = $derived(draft.name.trim() !== '' && draft.body.trim() !== '');

	async function insert(token: string) {
		if (!field) return;
		const next = insertAt(draft.body, token, field.selectionStart, field.selectionEnd);
		if (next.text.length > MAX_AUTO_MESSAGE_BODY) return;
		draft.body = next.text;
		await tick();
		field.focus();
		field.setSelectionRange(next.caret, next.caret);
	}

	function markPrivate(checked: boolean) {
		draft.private = checked;
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (complete && !saving) onsave();
	}
</script>

<form onsubmit={submit} aria-label={saved ? 'Edit message' : 'New message'}>
	<TextField label="Name" bind:value={draft.name} maxlength={MAX_AUTO_MESSAGE_NAME} required />
	<div class="field">
		<span>Send</span>
		<Dropdown options={TRIGGER_OPTIONS} bind:value={draft.trigger} label="Send" />
	</div>
	<label class="field">
		<span>Message</span>
		<textarea
			bind:this={field}
			bind:value={draft.body}
			rows="7"
			maxlength={MAX_AUTO_MESSAGE_BODY}
			required></textarea>
	</label>
	<div class="field">
		<span>Add a detail that fills itself in</span>
		<div class="fills">
			{#each FILL_INS as detail (detail.token)}
				<button type="button" class="fill" onclick={() => void insert(detail.token)}>
					{detail.label}
				</button>
			{/each}
		</div>
	</div>
	<div>
		{#if forcedPrivate}
			<p class="locked">
				<strong>Private check-in details.</strong>
				Guests can read this only from 48 hours before check-in until checkout.
			</p>
		{:else}
			<Toggle
				label="Private check-in details"
				sub={draft.private
					? 'Guests can read it only from 48 hours before check-in until checkout.'
					: 'Turn on if you type where keys are or any code.'}
				checked={draft.private}
				onchange={markPrivate}
			/>
		{/if}
		<Toggle label="Send this message" bind:checked={draft.enabled} />
	</div>
	{#if filled}
		<div class="field">
			<span>Preview</span>
			<p class="preview">{filled}</p>
		</div>
	{/if}
	<Button type="submit" fullWidth loading={saving} disabled={!complete}>Save</Button>
	{#if saved}
		<Button variant="danger" fullWidth disabled={saving} onclick={ondelete}>Delete</Button>
	{/if}
	<Button variant="ghost" fullWidth disabled={saving} onclick={oncancel}>Cancel</Button>
</form>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 600px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
		font-size: 14px;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 14px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		line-height: 1.4;
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.fills {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.fill {
		min-height: 34px;
		padding: 0 12px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		color: var(--bg-ink);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}
	.fill:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.locked {
		margin: 0;
		padding: 10px 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	.locked strong {
		display: block;
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 400;
	}
	.preview {
		margin: 0;
		padding: 12px 16px;
		border-radius: 18px 18px 18px 6px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		font-size: 15px;
		line-height: 1.4;
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}
</style>
