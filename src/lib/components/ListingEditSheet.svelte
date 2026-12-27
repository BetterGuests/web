<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { chooseListingCard, getHostBilling, type HostBilling } from '#lib/api/hostBilling.ts';
	import {
		fetchListingSetup,
		setListingWords,
		setMinimumNights,
		setNightlyPrice,
		type ListingSetup
	} from '#lib/api/listingMedia.ts';
	import { USE_DEFAULT, listingCardOptions } from '#lib/billing/card.ts';
	import { Button, Row, Skeleton, TextField } from '#lib/brand/index.ts';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import HouseRulesEditor from '#lib/components/HouseRulesEditor.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import {
		checkEdit,
		editOf,
		type ListingEdit,
		type ListingEditProblems
	} from '#lib/stays/listingEdit.ts';
	import { openSettings, settingsOverlay } from '#lib/ui/settingsOverlay.svelte.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		open: boolean;
		listing: HostListing;
		onsaved: (title: string) => void;
	}

	let { open = $bindable(false), listing, onsaved }: Props = $props();

	const formId = $props.id();

	let setup = $state<ListingSetup>();
	let billing = $state<HostBilling>();
	let edit = $state<ListingEdit>({ title: '', description: '', price: '', nights: '' });
	let card = $state(USE_DEFAULT);
	let problems = $state<ListingEditProblems>({});
	let problem = $state('');
	let failed = $state(false);
	let billingFailed = $state(false);
	let saving = $state(false);

	const cardOf = (from: HostBilling) => from.listingCards[listing.id] ?? USE_DEFAULT;

	async function loadBilling() {
		billingFailed = false;
		try {
			const fresh = await getHostBilling();
			const picked = billing && card !== cardOf(billing) ? card : cardOf(fresh);
			billing = fresh;
			card = fresh.cards.some((entry) => entry.id === picked) ? picked : USE_DEFAULT;
		} catch {
			billingFailed = true;
		}
	}

	async function load() {
		setup = undefined;
		billing = undefined;
		problems = {};
		problem = '';
		failed = false;
		void loadBilling();
		try {
			setup = await fetchListingSetup(listing.id);
			edit = editOf(setup);
		} catch {
			failed = true;
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving || !setup) return;
		problem = '';
		const checked = checkEdit(edit, setup);
		problems = checked.ok ? {} : checked.problems;
		if (!checked.ok) return;
		const { words, nightlyCents, minimumNights } = checked.changes;
		saving = true;
		try {
			if (words) {
				setup = await setListingWords(listing.id, words.title, words.description);
				onsaved(setup.facts.title);
			}
			if (nightlyCents !== undefined) setup = await setNightlyPrice(listing.id, nightlyCents);
			if (minimumNights !== undefined) setup = await setMinimumNights(listing.id, minimumNights);
			if (billing && card !== cardOf(billing)) {
				billing = await chooseListingCard(listing.id, card === USE_DEFAULT ? null : card);
			}
			open = false;
			showToast('Listing saved.');
		} catch (error) {
			problem = failureOf(error).message || 'That did not go through. Try again.';
		} finally {
			saving = false;
		}
	}

	$effect(() => {
		if (open) void untrack(load);
	});

	let settingsWereOpen = false;
	$effect(() => {
		const closed = settingsWereOpen && !settingsOverlay.open;
		settingsWereOpen = settingsOverlay.open;
		if (closed && open) void untrack(loadBilling);
	});
</script>

<Modal bind:open title="Edit listing">
	{#if failed}
		<RetryCard message="We could not load this listing." busy={false} onretry={load} />
	{:else if !setup}
		<div role="status" aria-busy="true" aria-label="Loading this listing">
			<Skeleton height="320px" radius="var(--bg-radius-card)" />
		</div>
	{:else}
		<div class="sheet">
			<form id={formId} onsubmit={save} oninput={() => (problems = {})} novalidate>
				<TextField label="Name" required error={problems.title} bind:value={edit.title} />
				<label class="field">
					<span>Description</span>
					<textarea
						rows="6"
						required
						aria-invalid={problems.description ? 'true' : undefined}
						aria-describedby={problems.description ? `${formId}-description` : undefined}
						bind:value={edit.description}></textarea>
				</label>
				{#if problems.description}
					<p id="{formId}-description" class="error" role="alert">{problems.description}</p>
				{/if}
				<div class="pair">
					<TextField
						label="Price per night ($)"
						inputmode="decimal"
						autocomplete="off"
						error={problems.price}
						bind:value={edit.price}
					/>
					<TextField
						label="Minimum nights"
						inputmode="numeric"
						autocomplete="off"
						error={problems.nights}
						bind:value={edit.nights}
					/>
				</div>
				<div class="field">
					<span>Payment method</span>
					{#if billing?.cards.length}
						<Dropdown
							label="Payment method"
							options={listingCardOptions(billing.cards)}
							bind:value={card}
						/>
						<p>We charge booking fees and boosts for this listing to this card.</p>
					{:else if billing}
						<p>You have no card on file yet.</p>
					{:else if billingFailed}
						<RetryCard message="We could not load your cards." busy={false} onretry={loadBilling} />
					{:else}
						<Skeleton height="44px" radius="var(--bg-radius-input)" />
					{/if}
					{#if billing}
						<Button
							variant="ghost"
							size="sm"
							onclick={() => {
								openSettings('billing');
							}}>{billing.cards.length ? 'Manage cards' : 'Add a card'}</Button
						>
					{/if}
				</div>
			</form>
			<HouseRulesEditor
				listingId={listing.id}
				{setup}
				onsaved={(saved: ListingSetup) => (setup = saved)}
			/>
			<nav aria-label="More to edit">
				<Row
					divider={false}
					label="Photos"
					sub={`${setup.photos.length} added`}
					href={resolve('/hosting/listings/[listingId]/photos', { listingId: listing.id })}
				/>
				<Row
					label="Booking page and other sites"
					href={resolve('/hosting/listings/[listingId]/price', { listingId: listing.id })}
				/>
			</nav>
		</div>
	{/if}
	{#snippet footer()}
		{#if setup}
			<ErrorToast message={problem} />
			<Button type="submit" form={formId} fullWidth loading={saving}>Save</Button>
		{/if}
	{/snippet}
</Modal>

<style>
	.sheet,
	form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		gap: 10px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.field > :global(.bg-button) {
		align-self: flex-start;
	}
	p {
		margin: 0;
		line-height: 1.45;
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
		line-height: 1.45;
		resize: none;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	textarea[aria-invalid='true'] {
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
	}
	.error {
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
