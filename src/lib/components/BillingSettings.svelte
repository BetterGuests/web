<script lang="ts">
	import { onMount } from 'svelte';
	import { fetchWallet, removeSavedCard } from '#lib/api/cards.ts';
	import {
		addressLines,
		brandName,
		expiryLabel,
		isExpired,
		walletName,
		type SavedCard
	} from '#lib/billing/cards.ts';
	import { Banner, Button, Row } from '#lib/brand/index.ts';
	import CardArtForm from '#lib/components/CardArtForm.svelte';
	import CardStyleForm from '#lib/components/CardStyleForm.svelte';
	import CardWallet from '#lib/components/CardWallet.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import Modal from '#lib/components/Modal.svelte';

	type Phase = 'loading' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let cards = $state<SavedCard[]>([]);
	let selectedId = $state('');
	let request: AbortController | undefined;
	let confirmOpen = $state(false);
	let removing = $state(false);
	let removeError = $state('');
	let artAvailable = $state(false);
	let artOpen = $state(false);
	let styleOpen = $state(false);

	const selected = $derived(cards.find((card) => card.id === selectedId));
	const address = $derived(selected ? addressLines(selected.billing) : []);

	async function load() {
		request?.abort();
		const current = new AbortController();
		request = current;
		phase = 'loading';
		try {
			const wallet = await fetchWallet(current.signal);
			if (current.signal.aborted) return;
			cards = wallet.cards;
			artAvailable = wallet.artAvailable;
			if (!cards.some((card) => card.id === selectedId)) selectedId = cards[0]?.id ?? '';
			phase = 'ready';
		} catch {
			if (!current.signal.aborted) phase = 'error';
		}
	}

	function select(id: string) {
		selectedId = id;
	}

	function addArt() {
		artOpen = true;
	}

	function artAdded() {
		artOpen = false;
		void load();
	}

	function editStyle() {
		styleOpen = true;
	}

	function styleSaved(bankName: string, color: string) {
		cards = cards.map((card) => (card.id === selectedId ? { ...card, bankName, color } : card));
		styleOpen = false;
	}

	function askToRemove() {
		removeError = '';
		confirmOpen = true;
	}

	async function remove() {
		const id = selectedId;
		if (!id || removing) return;
		removing = true;
		removeError = '';
		try {
			await removeSavedCard(id);
			cards = cards.filter((card) => card.id !== id);
			selectedId = cards[0]?.id ?? '';
			confirmOpen = false;
		} catch {
			removeError = 'We could not remove this card. Try again.';
		} finally {
			removing = false;
		}
	}

	onMount(() => {
		void load();
		return () => request?.abort();
	});
</script>

{#if phase === 'loading'}
	<p class="note" role="status">Opening your wallet.</p>
{:else if phase === 'error'}
	<Banner tone="error" title="We could not load your cards">Try again in a moment.</Banner>
	<Button variant="secondary" size="md" onclick={load}>Try again</Button>
{:else}
	<CardWallet {cards} {selectedId} onselect={select} />

	{#if selected}
		<h3 class="heading">Billing info</h3>
		<div class="details" aria-live="polite">
			<Row
				divider={false}
				label="{brandName(selected.brand)} ending {selected.last4}"
				sub={walletName(selected.wallet) ? `Saved with ${walletName(selected.wallet)}` : 'Card'}
				value="{isExpired(selected, new Date()) ? 'Expired' : 'Expires'} {expiryLabel(selected)}"
				tone="muted"
			/>
			<Row label="Name on card" sub={selected.billing.name || 'Not added'} />
			<Row label="Billing address" sub={address.join(', ') || 'Not added'} />
		</div>
	{/if}
	{#if selected}
		{#if !selected.artUrl}
			<Button variant="secondary" size="md" onclick={editStyle}>Style this card</Button>
			<Modal bind:open={styleOpen} narrow title="Style this card">
				{#if styleOpen}
					<CardStyleForm
						cardId={selected.id}
						bankName={selected.bankName ?? ''}
						color={selected.color ?? ''}
						onsaved={styleSaved}
					/>
				{/if}
			</Modal>
		{/if}
		{#if artAvailable && !selected.artUrl}
			<Button size="md" onclick={addArt}>Show my real card</Button>
			<Modal bind:open={artOpen} narrow title="Show my real card">
				{#if artOpen}
					<CardArtForm cardId={selected.id} onadded={artAdded} />
				{/if}
			</Modal>
		{/if}
		<Button variant="secondary" size="md" onclick={askToRemove}>Remove card</Button>
		<ConfirmDelete
			bind:open={confirmOpen}
			title="Remove this card?"
			message="{brandName(
				selected.brand
			)} ending {selected.last4} will no longer be saved for checkout."
			confirmLabel="Remove"
			busyLabel="Removing…"
			busy={removing}
			error={removeError}
			onconfirm={remove}
		/>
	{/if}
	<p class="note">
		Stripe keeps your card details for payments. To save a card, use the payment form at checkout.
		{#if artAvailable}
			If you show your real card, our card vault also stores it to fetch your bank's image.
		{/if}
	</p>
{/if}

<style>
	.heading {
		margin: 0;
		color: var(--bg-ink);
		font-size: 17px;
		font-weight: 500;
	}
	.details {
		padding: 4px 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: 20px;
		background: var(--bg-card);
	}
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.45;
	}
</style>
