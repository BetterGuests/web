<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { saveChorePlan } from '#lib/api/chores.ts';
	import { uploadChoreExample } from '#lib/api/listingMedia.ts';
	import { Button } from '#lib/brand/index.ts';
	import { formatMoney } from '#lib/cashback/bundles.ts';
	import Modal from '#lib/components/Modal.svelte';
	import SummaryCard from '#lib/components/SummaryCard.svelte';
	import {
		MAX_CHORES_PER_GROUP,
		MAX_CHORE_LABEL,
		MAX_CHORE_NOTE,
		amountCents,
		choreCount,
		copyPlan,
		newChore,
		offeredGroups,
		planProblem,
		totalCents,
		type Chore,
		type ChoreGroup
	} from '#lib/stays/chorePlan.ts';
	import { shareWords } from '#lib/stays/cleaningFee.ts';
	import { PHOTO_ACCEPT, photoChoiceProblem } from '#lib/stays/listingMedia.ts';
	import { toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		listingId: string;
		plan: ChoreGroup[];
		cleaningFeeCents?: number;
		onsaved: (plan: ChoreGroup[]) => void;
	}

	let { listingId, plan, cleaningFeeCents = 0, onsaved }: Props = $props();

	let open = $state(false);
	let drafts = $state<ChoreGroup[]>([]);
	let saving = $state(false);
	let uploading = $state<Chore | null>(null);
	let problem = $state('');

	const offered = $derived(offeredGroups(plan, cleaningFeeCents));
	const charging = $derived(cleaningFeeCents > 0);
	const total = $derived(totalCents(plan));
	const draftTotal = $derived(totalCents(drafts));

	const dollars = (cents: number) => formatMoney(cents / 100);

	function edit() {
		drafts = copyPlan(plan);
		problem = '';
		open = true;
	}

	async function attach(chore: Chore, event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		if (!file || uploading) return;
		problem = photoChoiceProblem(file.type, file.size, file.name);
		if (problem) return;
		uploading = chore;
		try {
			chore.photoKey = await uploadChoreExample(listingId, file);
			chore.photoUrl = URL.createObjectURL(file);
		} catch (error) {
			problem = toastMessage(error);
		} finally {
			uploading = null;
		}
	}

	function detach(chore: Chore) {
		chore.photoKey = '';
		chore.photoUrl = '';
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving || uploading) return;
		problem = planProblem(drafts, cleaningFeeCents);
		if (problem) return;
		saving = true;
		try {
			onsaved(await saveChorePlan(listingId, drafts));
			open = false;
		} catch (error) {
			problem = toastMessage(error);
		} finally {
			saving = false;
		}
	}
</script>

<SummaryCard
	title={charging ? 'Chores and cleaning fee' : 'Chores and cash back'}
	note={charging
		? `Guests earn back the ${dollars(cleaningFeeCents)} cleaning fee`
		: total
			? `Guests can earn up to ${dollars(total)}`
			: 'No cash back offered'}
	action="Edit"
	onedit={edit}
>
	{#each offered as group (group.key)}
		<div class="group">
			<p class="group-head">
				<strong>{group.label}</strong>
				{#if !charging}<span>{dollars(amountCents(group.amount) ?? 0)}</span>{/if}
			</p>
			<p class="names">{group.chores.map((chore) => chore.label).join(', ')}</p>
		</div>
	{/each}
	<p class="names">
		{#if charging}
			The fee is split evenly, {shareWords(cleaningFeeCents, choreCount(plan))}. You keep the share
			for a chore with no photo or a photo you reject. Changes apply to new bookings.
		{:else}
			Cash back comes out of your payout and is never more than 25% of what the guest paid. Changes
			apply to new bookings.
		{/if}
	</p>
</SummaryCard>

<Modal bind:open title={charging ? 'Chores and cleaning fee' : 'Chores and cash back'}>
	<form onsubmit={save} novalidate>
		{#each drafts as group (group.key)}
			<fieldset>
				<legend>{group.label}</legend>
				{#if !charging}
					<label class="amount">
						<span>Cash back in dollars</span>
						<input type="text" inputmode="decimal" autocomplete="off" bind:value={group.amount} />
					</label>
				{/if}
				{#each group.chores as chore, index (chore)}
					<div class="chore">
						<input
							type="text"
							aria-label="{group.label} chore {index + 1}"
							placeholder="What should the guest do?"
							maxlength={MAX_CHORE_LABEL}
							bind:value={chore.label}
						/>
						<textarea
							aria-label="How to do {chore.label || 'this chore'} (optional)"
							placeholder="How it has to be done (optional)"
							rows="2"
							maxlength={MAX_CHORE_NOTE}
							bind:value={chore.note}></textarea>
						{#if chore.photoUrl}
							<img src={chore.photoUrl} alt="Example of {chore.label || 'this chore'} done" />
						{/if}
						<div class="chore-actions">
							<label class="upload" class:busy={uploading !== null}>
								<input
									type="file"
									accept={PHOTO_ACCEPT}
									disabled={uploading !== null}
									onchange={(event) => void attach(chore, event)}
								/>
								{uploading === chore
									? 'Uploading…'
									: chore.photoKey
										? 'Change example photo'
										: 'Add example photo (optional)'}
							</label>
							{#if chore.photoKey}
								<Button
									variant="ghost"
									size="sm"
									onclick={() => {
										detach(chore);
									}}>Remove photo</Button
								>
							{/if}
							<Button
								variant="ghost"
								size="sm"
								onclick={() => {
									group.chores.splice(index, 1);
								}}>Remove chore</Button
							>
						</div>
					</div>
				{/each}
				{#if group.chores.length < MAX_CHORES_PER_GROUP}
					<Button
						variant="secondary"
						size="sm"
						onclick={() => {
							group.chores.push(newChore());
						}}>Add a chore</Button
					>
				{/if}
			</fieldset>
		{/each}
		<p class="names">
			{#if charging}
				Your {dollars(cleaningFeeCents)} cleaning fee splits across these chores{choreCount(drafts)
					? `, ${shareWords(cleaningFeeCents, choreCount(drafts))}`
					: ''}.
			{:else}
				Up to {dollars(draftTotal)} per stay, never more than 25% of what the guest paid.
			{/if}
		</p>
		<ErrorToast message={problem} />
		<Button type="submit" size="md" loading={saving} disabled={uploading !== null}
			>Save chores</Button
		>
	</form>
</Modal>

<style>
	p {
		margin: 0;
	}
	.group-head {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.names {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	fieldset {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 10px;
		padding: 0;
		font-size: 18px;
		font-weight: 500;
	}
	.amount {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 14px;
	}
	.amount input {
		width: 110px;
	}
	.chore {
		display: flex;
		flex-direction: column;
		align-self: stretch;
		gap: 8px;
		padding: 12px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-sunken);
	}
	input[type='text'],
	textarea {
		box-sizing: border-box;
		min-width: 0;
		padding: 12px 14px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-chip);
		background: var(--bg-ground);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}
	textarea {
		resize: vertical;
	}
	input:focus-visible,
	textarea:focus-visible,
	.upload:has(input:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	img {
		width: 160px;
		aspect-ratio: 4 / 3;
		border-radius: 12px;
		object-fit: cover;
	}
	.chore-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.upload {
		position: relative;
		padding: 8px 14px;
		border: 1.5px dashed var(--bg-ink-3);
		border-radius: var(--bg-radius-pill);
		font-size: 14px;
		cursor: pointer;
	}
	.upload.busy {
		cursor: default;
		opacity: 0.6;
	}
	.upload input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
</style>
