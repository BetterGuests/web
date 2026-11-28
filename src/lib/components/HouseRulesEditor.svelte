<script lang="ts">
	import { resolve } from '$app/paths';
	import { setHouseRules, type ListingSetup } from '#lib/api/listingMedia.ts';
	import { Button, Checkbox } from '#lib/brand/index.ts';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import SummaryCard from '#lib/components/SummaryCard.svelte';
	import {
		draftRules,
		draftedRules,
		hostRules,
		unlistedRules,
		type RuleDraft
	} from '#lib/stays/houseRules.ts';
	import { formatClock } from '#lib/trips/trips.ts';
	import { toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		listingId: string;
		setup: ListingSetup;
		onsaved: (setup: ListingSetup) => void;
	}

	let { listingId, setup, onsaved }: Props = $props();

	let open = $state(false);
	let drafts = $state<RuleDraft[]>([]);
	let saving = $state(false);
	let problem = $state('');

	const rules = $derived(hostRules(setup.rules, setup.rulesSet));
	const dropped = $derived(unlistedRules(setup.ruleOptions, rules));
	const times = $derived(
		[
			setup.facts.checkInTime && `Check-in after ${formatClock(setup.facts.checkInTime)}`,
			setup.facts.checkOutTime && `Checkout before ${formatClock(setup.facts.checkOutTime)}`
		].filter(Boolean)
	);

	function edit() {
		drafts = draftRules(setup.ruleOptions, rules);
		problem = '';
		open = true;
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		saving = true;
		problem = '';
		try {
			onsaved(await setHouseRules(listingId, draftedRules(drafts)));
			open = false;
		} catch (error) {
			problem = toastMessage(error);
		} finally {
			saving = false;
		}
	}
</script>

<SummaryCard title="House rules" action="Edit" onedit={edit}>
	<ul class="shown">
		{#each times as time (time)}
			<li>{time}</li>
		{/each}
		{#each rules as rule, index (index)}
			<li>{rule}</li>
		{/each}
	</ul>
</SummaryCard>

<Modal bind:open title="House rules">
	<form onsubmit={save}>
		<p class="note">
			Pick the rules for your place.
			<a href={resolve('/hosting/listings/[listingId]/arrival', { listingId })}
				>Change check-in and checkout times</a
			>.
		</p>
		{#if dropped.length}
			<p class="note">Saving removes rules that aren't on the list: {dropped.join('; ')}.</p>
		{/if}
		{#each drafts as draft (draft.option.key)}
			<div class="rule">
				<Checkbox bind:checked={draft.on}>{draft.option.label}</Checkbox>
				{#if draft.on && draft.option.choices.length}
					<div class="choices">
						{#each draft.option.choices as choices, slot (slot)}
							<Dropdown
								label={draft.option.choices.length > 1
									? `${draft.option.label} ${slot === 0 ? 'start' : 'end'}`
									: draft.option.label}
								options={choices.map((value) => ({ value, label: value }))}
								value={draft.values[slot] ?? ''}
								onchange={(value: string) => {
									draft.values[slot] = value;
								}}
							/>
						{/each}
					</div>
				{/if}
			</div>
		{/each}
		{#if problem}<p class="error" role="alert">{problem}</p>{/if}
		<Button type="submit" size="md" loading={saving} disabled={!drafts.length}>Save rules</Button>
	</form>
</Modal>

<style>
	.shown {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.rule {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding-left: 38px;
	}
	.choices > :global(*) {
		min-width: 140px;
	}
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	.note a {
		color: inherit;
		font-weight: 600;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
