<script lang="ts">
	import { failureOf } from '#lib/api/api.ts';
	import {
		AUTHORITY_RULES,
		authorityRule,
		missingFromSubmission,
		type AttachmentKind,
		type DocumentType,
		type Relationship
	} from '#lib/api/authority.ts';
	import {
		ACCEPTED_TYPES,
		acceptedFile,
		documentLabel,
		uploadProof,
		type ProofSummary
	} from '#lib/api/proofs.ts';
	import { Button } from '#lib/brand/index.ts';
	import DocumentCheck from '#lib/components/DocumentCheck.svelte';

	interface Props {
		listingId: string;
		personaCheck: boolean;
		previousProofId?: string;
		onresult: (proof: ProofSummary) => void;
	}

	let { listingId, personaCheck, previousProofId, onresult }: Props = $props();

	let relationship = $state<Relationship>('owner');
	let chosenDocument = $state<DocumentType>('deed');
	let file = $state<File | null>(null);
	let attachments = $state<Partial<Record<AttachmentKind, File>>>({});
	let ownerName = $state('');
	let ownerContact = $state('');
	let expiresOn = $state('');
	let uploadInstead = $state(false);
	let uploading = $state(false);
	let message = $state('');

	const today = new Date().toISOString().slice(0, 10);
	const rule = $derived(authorityRule(relationship));
	const documentType = $derived(
		rule.documents.includes(chosenDocument) ? chosenDocument : (rule.documents[0] ?? 'deed')
	);
	const usePersona = $derived(personaCheck && relationship === 'owner' && !uploadInstead);
	const extras = $derived(
		rule.attachments.flatMap((entry) => {
			const chosen = attachments[entry.kind];
			return chosen ? [{ kind: entry.kind, file: chosen }] : [];
		})
	);

	function picked(event: Event): File | null {
		const chosen = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
		message = chosen ? (acceptedFile(chosen) ?? '') : '';
		return message ? null : chosen;
	}

	function pickExtra(kind: AttachmentKind, event: Event) {
		attachments = { ...attachments, [kind]: picked(event) ?? undefined };
	}

	async function send() {
		if (uploading) return;
		message = missingFromSubmission(
			rule,
			!!file,
			extras.map((entry) => entry.kind),
			{ name: ownerName, contact: ownerContact, expiresOn },
			today
		);
		if (message || !file) return;
		uploading = true;
		try {
			onresult(
				await uploadProof(listingId, {
					relationship,
					documentType,
					file,
					attachments: extras,
					ownerName: rule.needsOwner ? ownerName : '',
					ownerContact: rule.needsOwner ? ownerContact : '',
					expiresOn: rule.needsOwner ? expiresOn : ''
				})
			);
		} catch (error) {
			message = failureOf(error).message || 'That did not go through. Try again.';
		} finally {
			uploading = false;
		}
	}
</script>

<label class="field">
	<span>How are you connected to this home?</span>
	<select
		bind:value={relationship}
		onchange={() => {
			file = null;
			attachments = {};
			message = '';
		}}
	>
		{#each AUTHORITY_RULES as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</label>

<p class="hint">
	{#if rule.needsOwner}
		Our team reviews this and may contact the owner. The listing pauses when your permission ends.
	{:else if relationship === 'company_owner'}
		Send a document naming the company at this address. Our team reviews it.
	{:else}
		Send a document with your name and the listing address. Deeds and recent tax bills can be
		approved right away.
	{/if}
</p>

<label class="field">
	<span>Document</span>
	<select
		value={documentType}
		onchange={(event) => (chosenDocument = event.currentTarget.value as DocumentType)}
	>
		{#each rule.documents as type (type)}
			<option value={type}>{documentLabel(type)}</option>
		{/each}
	</select>
</label>

{#if usePersona}
	<p class="hint">
		Persona, our verification partner, checks and holds it, and the Better Guests team can see it
		there.
	</p>
	<DocumentCheck {listingId} {documentType} {previousProofId} {onresult} />
	<Button variant="ghost" size="md" onclick={() => (uploadInstead = true)}>
		Upload it for manual review instead
	</Button>
{:else}
	{#key relationship}
		<label class="field">
			<span>File (PDF or image, up to 15 MB)</span>
			<input
				type="file"
				accept={ACCEPTED_TYPES.join(',')}
				onchange={(event) => (file = picked(event))}
			/>
		</label>
		{#each rule.attachments as entry (entry.kind)}
			<label class="field">
				<span>{entry.label}{entry.required ? '' : ' (optional)'}</span>
				<input
					type="file"
					accept={ACCEPTED_TYPES.join(',')}
					onchange={(event) => {
						pickExtra(entry.kind, event);
					}}
				/>
			</label>
		{/each}
	{/key}
	{#if rule.needsOwner}
		<label class="field">
			<span>Owner’s name</span>
			<input type="text" maxlength="200" autocomplete="off" bind:value={ownerName} />
		</label>
		<label class="field">
			<span>Owner’s email or phone</span>
			<input type="text" maxlength="254" autocomplete="off" bind:value={ownerContact} />
		</label>
		<label class="field">
			<span>Your permission ends on</span>
			<input type="date" min={today} bind:value={expiresOn} />
		</label>
	{/if}
	<p class="hint">
		Only the Better Guests team can see what you upload. We delete it soon after a rejection, or 90
		days after approval.
	</p>
	{#if message}<p class="error" role="alert">{message}</p>{/if}
	<Button loading={uploading} disabled={!file} onclick={send}>Send for review</Button>
{/if}

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 13px;
		color: var(--bg-ink-2);
	}
	select,
	input {
		box-sizing: border-box;
		width: 100%;
		padding: 10px 12px;
		border: 1px solid var(--bg-ink-2);
		border-radius: 12px;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
	}
	.hint {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	.error {
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
