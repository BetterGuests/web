<script lang="ts">
	import { onMount } from 'svelte';
	import { failureOf } from '#lib/api/api.ts';
	import {
		chooseListingCard,
		getHostBilling,
		makeDefaultCard,
		removeCard,
		type HostBilling
	} from '#lib/api/hostBilling.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import {
		USE_DEFAULT,
		cardExpiry,
		cardLabel,
		isExpired,
		listingCardOptions,
		listingsPaidWith,
		needsNewCard,
		type HostCard
	} from '#lib/billing/card.ts';
	import { Banner, Button, Row, Skeleton } from '#lib/brand/index.ts';
	import CardSetupForm from '#lib/components/CardSetupForm.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { withoutHidden } from '#lib/stays/hiddenListings.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const TRY_AGAIN = 'That did not go through. Try again.';

	let billing = $state<HostBilling>();
	let listings = $state<HostListing[]>([]);
	let loading = $state(true);
	let adding = $state(false);
	let busy = $state('');
	let doomed = $state<HostCard>();
	let confirming = $state(false);

	const shown = $derived(withoutHidden(listings));
	const options = $derived(billing ? listingCardOptions(billing.cards) : []);
	const doomedCount = $derived(
		billing && doomed ? listingsPaidWith(billing.listingCards, doomed.id) : 0
	);

	async function load() {
		loading = true;
		try {
			[billing, listings] = await Promise.all([getHostBilling(), listHostListings()]);
		} catch {
			billing = undefined;
		} finally {
			loading = false;
		}
	}

	async function change(key: string, work: () => Promise<HostBilling>): Promise<boolean> {
		if (busy) return false;
		busy = key;
		try {
			billing = await work();
			return true;
		} catch (error) {
			showToast(failureOf(error).message || TRY_AGAIN);
			return false;
		} finally {
			busy = '';
		}
	}

	async function useAsDefault(card: HostCard) {
		const wasOnHold = billing?.onHold;
		const changed = await change(card.id, () => makeDefaultCard(card.id));
		if (changed && wasOnHold && billing?.onHold) {
			showToast('That card did not go through. Use another card.');
		}
	}

	async function remove() {
		const card = doomed;
		if (!card) return;
		if (await change(card.id, () => removeCard(card.id))) confirming = false;
	}

	async function pick(listingId: string, value: string) {
		const card = value === USE_DEFAULT ? null : value;
		const changed = await change(listingId, () => chooseListingCard(listingId, card));
		if (!changed && billing) billing = { ...billing };
	}

	function cardSaved(saved: HostBilling) {
		billing = saved;
		adding = false;
	}

	onMount(() => {
		void load();
	});
</script>

{#if billing}
	<div class="billing">
		<p class="body">
			When a booking confirms, we charge your card 10% of the stay price, not counting cleaning.
			Boosts use the same card.
		</p>
		{#if billing.onHold}
			<Banner tone="error" title="A booking fee did not go through">
				Add a card or pick another default card. We charge the unpaid fee to it right away.
			</Banner>
		{/if}

		{#if billing.cards.length}
			<ul class="cards" aria-label="Your cards">
				{#each billing.cards as card, index (card.id)}
					<li>
						<Row
							divider={index > 0}
							label={cardLabel(card)}
							sub="{isExpired(card, new Date()) ? 'Expired' : 'Expires'} {cardExpiry(card)}"
							value={card.isDefault ? 'Default' : undefined}
							tone="green"
						>
							{#snippet leading()}<Icon name="card" />{/snippet}
							{#snippet trailing()}
								{#if !card.isDefault}
									<span class="actions">
										<Button
											variant="ghost"
											size="sm"
											loading={busy === card.id && !confirming}
											disabled={!!busy}
											aria-label="Make {cardLabel(card)} the default"
											onclick={() => useAsDefault(card)}>Make default</Button
										>
										<Button
											variant="ghost"
											size="sm"
											disabled={!!busy}
											aria-label="Remove {cardLabel(card)}"
											onclick={() => {
												doomed = card;
												confirming = true;
											}}>Remove</Button
										>
									</span>
								{/if}
							{/snippet}
						</Row>
					</li>
				{/each}
			</ul>
			<p class="note">
				{billing.cards.length === 1
					? 'Hosts need at least one card on file. To replace this one, add the new card first.'
					: 'Hosts need at least one card on file. To remove the default, make another card the default first.'}
			</p>
		{/if}

		{#if adding || !billing.cards.length}
			<section class="form" aria-label="Add a card">
				<CardSetupForm makeDefault={needsNewCard(billing)} onsaved={cardSaved} />
				{#if billing.cards.length}
					<Button variant="ghost" onclick={() => (adding = false)}>Cancel</Button>
				{/if}
			</section>
		{:else}
			<Button variant="secondary" size="md" onclick={() => (adding = true)}>Add a card</Button>
		{/if}

		{#if shown.length && billing.cards.length}
			<section class="listings" aria-labelledby="listing-cards-heading">
				<h3 id="listing-cards-heading">Card for each listing</h3>
				{#if billing.cards.length === 1}
					<p class="note">Add a second card to charge listings to different cards.</p>
				{/if}
				<ul>
					{#each shown as listing (listing.id)}
						<li class="listing">
							<span class="name">{listing.title}</span>
							{#key billing}
								<Dropdown
									label="Card for {listing.title}"
									{options}
									value={billing.listingCards[listing.id] ?? USE_DEFAULT}
									onchange={(value: string) => {
										void pick(listing.id, value);
									}}
								/>
							{/key}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
{:else if loading}
	<div role="status" aria-busy="true" aria-label="Loading your cards">
		<Skeleton height="160px" radius="var(--bg-radius-card)" />
	</div>
{:else}
	<RetryCard message="We could not load your cards." busy={false} onretry={load} />
{/if}

<ConfirmDelete
	bind:open={confirming}
	title="Remove {doomed ? cardLabel(doomed) : 'card'}?"
	message={doomedCount
		? `${doomedCount === 1 ? '1 listing uses' : `${doomedCount} listings use`} this card. We will charge your default card instead.`
		: 'We will not charge this card again.'}
	confirmLabel="Remove"
	busyLabel="Removing…"
	busy={!!busy}
	onconfirm={remove}
/>

<style>
	.billing,
	.listings,
	.form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.billing > :global(.bg-button) {
		align-self: flex-start;
	}
	.listings {
		gap: 10px;
		margin-top: 12px;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.cards {
		padding: 4px 16px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 6px;
	}
	.listing {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 260px);
		align-items: center;
		gap: 8px 16px;
		padding: 10px 0;
	}
	.name {
		overflow-wrap: anywhere;
		font-size: 15px;
	}
	h3 {
		margin: 0;
		font-size: 15px;
		font-weight: 600;
	}
	.body,
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.note {
		font-size: 13px;
	}
	@media (max-width: 520px) {
		.listing {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
