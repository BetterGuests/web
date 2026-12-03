<script lang="ts">
	import { onMount } from 'svelte';
	import { failureOf } from '#lib/api/api.ts';
	import { getDiscountTiers, saveDiscountTiers } from '#lib/api/discounts.ts';
	import { Button, TextField } from '#lib/brand/index.ts';
	import FormSkeleton from '#lib/components/FormSkeleton.svelte';
	import HubPage from '#lib/components/HubPage.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { discountsProblem, type DiscountTiers } from '#lib/stays/guestDiscount.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let failure = $state<unknown>(null);
	let saved = $state.raw<DiscountTiers | null>(null);
	let percents = $state<string[]>([]);
	let saving = $state(false);

	function show(next: DiscountTiers) {
		saved = next;
		percents = next.tiers.map((entry) => String(entry.percent));
	}

	async function load() {
		phase = 'loading';
		try {
			show(await getDiscountTiers());
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving || !saved) return;
		const problem = discountsProblem(percents, saved.maxPercent);
		if (problem) {
			showToast(problem);
			return;
		}
		saving = true;
		try {
			show(await saveDiscountTiers(saved.tiers, percents));
			showToast('Discounts saved.', { tone: 'info' });
		} catch (error) {
			showToast(failureOf(error).message || 'That did not save. Try again.');
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<HubPage title="Guest discounts">
	{#if phase === 'loading'}
		<FormSkeleton />
	{:else if phase === 'error' || !saved}
		<ProblemScreen error={failure} onretry={load} />
	{:else}
		<form class="tiers" onsubmit={save} novalidate>
			{#each saved.tiers as entry, index (entry.tier)}
				<TextField
					label={`${entry.label} (% off)`}
					inputmode="numeric"
					autocomplete="off"
					clearable={false}
					bind:value={percents[index]}
				/>
			{/each}
			<Button variant="primary" size="md" type="submit" loading={saving}>Save</Button>
		</form>
	{/if}
</HubPage>

<style>
	.tiers {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 16px;
		width: 100%;
		max-width: 420px;
	}
	.tiers :global(.bg-field) {
		width: 100%;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
</style>
