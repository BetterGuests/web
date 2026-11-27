<script lang="ts">
	import { setHouseRules, type ListingSetup } from '#lib/api/listingMedia.ts';
	import { Button } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import SummaryCard from '#lib/components/SummaryCard.svelte';
	import { MAX_RULES, MAX_RULE_LENGTH, cleanRules, hostRules } from '#lib/stays/houseRules.ts';
	import { formatClock } from '#lib/trips/trips.ts';
	import { toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		listingId: string;
		setup: ListingSetup;
		onsaved: (setup: ListingSetup) => void;
	}

	let { listingId, setup, onsaved }: Props = $props();

	let open = $state(false);
	let drafts = $state<{ id: number; text: string }[]>([]);
	let nextId = 0;
	let saving = $state(false);
	let problem = $state('');

	const rules = $derived(hostRules(setup.rules, setup.rulesSet));
	const times = $derived(
		[
			setup.facts.checkInTime && `Check-in after ${formatClock(setup.facts.checkInTime)}`,
			setup.facts.checkOutTime && `Checkout before ${formatClock(setup.facts.checkOutTime)}`
		].filter(Boolean)
	);

	function draft(text: string) {
		nextId += 1;
		return { id: nextId, text };
	}

	function edit() {
		drafts = rules.map(draft);
		problem = '';
		open = true;
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		saving = true;
		problem = '';
		try {
			onsaved(await setHouseRules(listingId, cleanRules(drafts.map((rule) => rule.text))));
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
		{#each drafts as rule, index (rule.id)}
			<div class="rule">
				<input
					type="text"
					aria-label="Rule {index + 1}"
					placeholder="No parties or events"
					maxlength={MAX_RULE_LENGTH}
					bind:value={rule.text}
				/>
				<button
					type="button"
					class="remove"
					aria-label="Remove rule {index + 1}"
					onclick={() => {
						drafts = drafts.filter((other) => other.id !== rule.id);
					}}
				>
					<Icon name="trash" size={18} />
				</button>
			</div>
		{/each}
		{#if drafts.length < MAX_RULES}
			<Button
				variant="secondary"
				size="md"
				onclick={() => {
					drafts = [...drafts, draft('')];
				}}>Add a rule</Button
			>
		{/if}
		{#if problem}<p class="error" role="alert">{problem}</p>{/if}
		<Button type="submit" size="md" loading={saving}>Save rules</Button>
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
		gap: 12px;
	}
	.rule {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	input {
		flex: 1;
		min-width: 0;
		height: 48px;
		padding: 0 14px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: 14px;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}
	input:focus-visible,
	.remove:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.remove {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.remove:hover {
		color: var(--bg-error);
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
