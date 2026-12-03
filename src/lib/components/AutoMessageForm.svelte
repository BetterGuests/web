<script lang="ts">
	import { resolve } from '$app/paths';
	import { TextField, Toggle } from '#lib/brand/index.ts';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MessageField from '#lib/components/MessageField.svelte';
	import type { Coverage } from '#lib/stays/autoMessageCoverage.ts';
	import {
		DOOR_CODE_TRIGGER,
		FILL_INS,
		MAX_AUTO_MESSAGE_BODY,
		MAX_AUTO_MESSAGE_NAME,
		TRIGGER_OPTIONS,
		fillIn,
		quotesEntryCode,
		usesArrivalDetails,
		type AutoMessageDraft,
		type FillValues
	} from '#lib/stays/autoMessages.ts';

	interface Props {
		id: string;
		draft: AutoMessageDraft;
		preview: FillValues;
		coverage?: Coverage;
		onsubmit: () => void;
	}

	let { id, draft = $bindable(), preview, coverage, onsubmit }: Props = $props();

	const SHOW_REMAINING_FROM = 100;

	const uid = $props.id();
	const messageLabel = `${uid}-message`;
	const detailsLabel = `${uid}-details`;

	let field = $state<{
		focus: () => void;
		insert: (token: (typeof FILL_INS)[number]['token']) => void;
	}>();

	const forcedPrivate = $derived(usesArrivalDetails(draft.body));
	const doorCode = $derived(quotesEntryCode(draft.body));

	$effect(() => {
		if (doorCode && draft.trigger !== DOOR_CODE_TRIGGER) draft.trigger = DOOR_CODE_TRIGGER;
	});
	const filled = $derived(fillIn(draft.body, preview));
	const remaining = $derived(MAX_AUTO_MESSAGE_BODY - draft.body.length);

	function markPrivate(checked: boolean) {
		draft.private = checked;
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onsubmit();
	}
</script>

<form {id} onsubmit={submit}>
	<TextField label="Name" bind:value={draft.name} maxlength={MAX_AUTO_MESSAGE_NAME} required />
	{#if doorCode}
		<div class="field">
			<span>Send</span>
			<p class="locked">
				<strong>48 hours before check-in.</strong>
				The door code is sent only when guests need it, using the code saved on each listing.
			</p>
			{#if coverage}
				{#if coverage.missing.length === 0}
					<p class="coverage">Every listing has a door code.</p>
				{:else}
					<p class="coverage">
						No message goes out for a listing without a code. Add one for
						{#each coverage.missing as listing, index (listing.id)}{index > 0 ? ', ' : ' '}<a
								href={resolve('/hosting/listings/[listingId]/arrival', { listingId: listing.id })}
								>{listing.title}</a
							>{/each}.
					</p>
				{/if}
			{/if}
		</div>
	{:else}
		<div class="field">
			<span>Send</span>
			<Dropdown options={TRIGGER_OPTIONS} bind:value={draft.trigger} label="Send" />
		</div>
	{/if}
	<div class="field">
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<span id={messageLabel} onclick={() => field?.focus()}>Message</span>
		<MessageField
			bind:this={field}
			bind:value={draft.body}
			limit={MAX_AUTO_MESSAGE_BODY}
			labelledby={messageLabel}
			placeholder="Write your message"
		/>
		{#if remaining <= SHOW_REMAINING_FROM}
			<p class="remaining" role="status">
				{remaining > 0 ? `${remaining} characters left` : 'No characters left'}
			</p>
		{/if}
	</div>
	<div class="field" role="group" aria-labelledby={detailsLabel}>
		<span id={detailsLabel}>Add a detail</span>
		<div class="fills">
			{#each FILL_INS as detail (detail.token)}
				<button
					type="button"
					class="fill"
					onmousedown={(event) => {
						event.preventDefault();
					}}
					onclick={() => field?.insert(detail.token)}
				>
					<Icon name={detail.icon} size={16} />
					{detail.label}
				</button>
			{/each}
		</div>
	</div>
	<div>
		{#if forcedPrivate}
			<p class="locked">
				<strong>Private check-in details.</strong>
				Guests can read this from 48 hours before check-in, once free cancellation has ended, until checkout.
			</p>
		{:else}
			<Toggle
				label="Private check-in details"
				sub={draft.private
					? 'Guests can read it from 48 hours before check-in, once free cancellation has ended, until checkout.'
					: 'Turn on for key locations or codes.'}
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
</form>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
		font-size: 14px;
	}
	.coverage {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.45;
	}
	.coverage a {
		color: inherit;
		font-weight: 600;
	}
	.remaining {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.fills {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.fill {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 12px 0 10px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		color: var(--bg-ink);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
		user-select: none;
		-webkit-tap-highlight-color: transparent;
	}
	.fill:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (pointer: coarse) {
		.fill {
			min-height: 44px;
		}
	}
	@media (hover: hover) {
		.fill:hover {
			box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.fill {
			transition:
				box-shadow var(--bg-hover-time) var(--bg-hover-ease),
				scale var(--motion-press) var(--bg-hover-ease);
		}
		.fill:active {
			scale: 0.95;
		}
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
		align-self: flex-end;
		max-width: min(100%, 420px);
		margin: 0;
		padding: 12px 16px;
		border-radius: 18px 18px 6px 18px;
		background: var(--bg-bubble-sent);
		color: var(--bg-bubble-sent-ink);
		font-size: 15px;
		line-height: 1.4;
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}
</style>
