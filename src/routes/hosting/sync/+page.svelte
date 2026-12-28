<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { previewPmsSync, syncPmsPlaces } from '#lib/api/pms.ts';
	import { BrandLoader, Button, Checkbox, TextField } from '#lib/brand/index.ts';
	import PageShell from '#lib/components/PageShell.svelte';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { PMS_PROVIDERS } from '#lib/content/pmsProviders.ts';
	import { copyFor, copyNote } from '#lib/stays/photoCopies.ts';
	import { followPhotoCopying, photoCopying } from '#lib/stays/photoCopying.svelte.ts';
	import { asSentence, inBatches } from '#lib/stays/pmsImport.ts';
	import {
		addressDiffers,
		changesBetween,
		chosenPairs,
		firstMatches,
		NIGHTLY_PRICE_LABEL,
		matchPlace,
		photoPlan,
		syncLabel,
		type Matches,
		type SyncOutcome,
		type SyncPlace,
		type SyncPreview
	} from '#lib/stays/pmsSync.ts';
	import { toggleAll } from '#lib/ui/selection.ts';

	const PROVIDER = 'hospitable';
	const SYNC_PATH = '/hosting/sync';
	const KEY_NEEDED = 400;

	const hospitable = PMS_PROVIDERS.find((system) => system.id === PROVIDER);

	let step = $state<'loading' | 'connect' | 'choose' | 'done'>('loading');
	let secret = $state('');
	let busy = $state(false);
	let message = $state('');
	let preview = $state.raw<SyncPreview>({ places: [], listings: [] });
	let matches = $state.raw<Matches>({});
	let chosen = $state<string[]>([]);
	let outcomes = $state<SyncOutcome[]>([]);

	const listingsById = $derived(new Map(preview.listings.map((listing) => [listing.id, listing])));
	const placesById = $derived(new Map(preview.places.map((place) => [place.id, place])));
	const matched = $derived(
		preview.places.filter((place) => matches[place.id]).map((place) => place.id)
	);
	const pairs = $derived(chosenPairs(matches, chosen));

	async function explain(error: unknown) {
		const agePath = ageConfirmationPath(error, SYNC_PATH);
		if (agePath) {
			await goto(resolve(agePath));
			return;
		}
		const reason = failureOf(error).message;
		message = reason ? asSentence(reason) : 'That did not go through. Try again.';
	}

	async function find() {
		busy = true;
		message = '';
		try {
			preview = await previewPmsSync({ provider: PROVIDER, account: '', secret: secret.trim() });
			matches = firstMatches(preview.places);
			chosen = [];
			step = 'choose';
		} catch (error) {
			const keyNeeded = failureOf(error).status === KEY_NEEDED && !secret.trim();
			step = 'connect';
			if (!keyNeeded) await explain(error);
		} finally {
			busy = false;
		}
	}

	function connect(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		if (!secret.trim()) {
			message = 'Paste your token to connect.';
			return;
		}
		void find();
	}

	function match(place: SyncPlace, listingId: string) {
		matches = matchPlace(matches, place.id, listingId);
		chosen = chosen.filter((id) => id !== place.id && matches[id]);
	}

	function toggle(id: string, on: boolean) {
		const others = chosen.filter((entry) => entry !== id);
		chosen = on ? [...others, id] : others;
	}

	async function overwrite() {
		if (busy || pairs.length === 0) return;
		busy = true;
		message = '';
		const connection = { provider: PROVIDER, account: '', secret: secret.trim() };
		try {
			for (const batch of inBatches(pairs)) {
				outcomes = [...outcomes, ...(await syncPmsPlaces(connection, batch))];
			}
			secret = '';
		} catch (error) {
			await explain(error);
		} finally {
			busy = false;
			if (outcomes.length > 0) step = 'done';
		}
	}

	function resultNote(outcome: SyncOutcome): string {
		if (!outcome.synced) return `Not updated. ${asSentence(outcome.message)}`.trim();
		if (outcome.photosQueued === 0) return 'Updated. Its photos stay as they were.';
		const copy = copyFor(photoCopying.copies, outcome.listingId);
		if (!copy) return 'Updated. Its photos are next.';
		if (copy.done && copy.saved === 0)
			return 'Updated, but the photos did not copy. We kept the ones you had.';
		return `Updated. ${copyNote(copy)}.`;
	}

	$effect(() => {
		if (step === 'done') return followPhotoCopying();
		return undefined;
	});

	onMount(() => {
		void find();
	});
</script>

<PageShell title="Update from Hospitable" narrow>
	<div class="flow">
		{#if step === 'loading'}
			<div class="loading"><BrandLoader message="Finding your places in Hospitable" /></div>
		{:else if step === 'connect'}
			<p>
				Connect Hospitable to match its places to your listings. Nothing changes until you choose.
			</p>
			{#if hospitable?.connection}
				<ol>
					{#each hospitable.connection.steps as instruction (instruction)}
						<li>{instruction}</li>
					{/each}
				</ol>
				<form onsubmit={connect} novalidate>
					<TextField
						label={hospitable.connection.secretLabel}
						type="password"
						autocomplete="off"
						spellcheck="false"
						disabled={busy}
						bind:value={secret}
					/>
					<p class="note">We lock your token with a key only our server holds.</p>
					{#if message}<p class="problem" role="alert">{message}</p>{/if}
					<Button type="submit" variant="dark" fullWidth loading={busy}>Find my places</Button>
				</form>
			{/if}
		{:else if step === 'choose'}
			<p>
				Match each Hospitable place to its listing here, then choose which to overwrite. The
				listing’s name, link, reviews, bookings and messages stay.
			</p>
			{#if preview.places.length === 0}
				<p>We found no places on that Hospitable account.</p>
			{:else if preview.listings.length === 0}
				<p>You have no listings to update yet.</p>
			{:else}
				{#if matched.length > 1}
					<div class="tally">
						<span class="note" role="status">{chosen.length} of {matched.length} selected</span>
						<Button
							variant="ghost"
							size="sm"
							disabled={busy}
							onclick={() => {
								chosen = toggleAll(chosen, matched);
							}}
						>
							{matched.every((id) => chosen.includes(id)) ? 'Clear all' : 'Select all'}
						</Button>
					</div>
				{/if}
				<ul>
					{#each preview.places as place (place.id)}
						{@const listing = listingsById.get(matches[place.id] ?? '')}
						<li class="card">
							<div class="place">
								{#if place.coverUrl}
									<img
										src={place.coverUrl}
										alt=""
										width="56"
										height="56"
										loading="lazy"
										referrerpolicy="no-referrer"
									/>
								{/if}
								<div class="what">
									<strong>{place.name || 'Unnamed place'}</strong>
									<span class="note">{place.address}</span>
								</div>
							</div>
							<label class="match">
								<span>Listing on Better Guests</span>
								<select
									disabled={busy}
									value={matches[place.id] ?? ''}
									onchange={(event) => {
										match(place, event.currentTarget.value);
									}}
								>
									<option value="">Not matched</option>
									{#each preview.listings as option (option.id)}
										<option value={option.id}>
											{option.details.title}{option.published ? '' : ' (draft)'}, {option.address}
										</option>
									{/each}
								</select>
							</label>
							{#if listing}
								{@const changes = changesBetween(listing.details, place.details)}
								{#if addressDiffers(listing, place)}
									<p class="warning">
										The addresses differ. Here it is {listing.address}. We never change the address,
										so check this is the same place.
									</p>
								{/if}
								{#if changes.length > 0}
									<div class="sides note" aria-hidden="true">
										<span>Here now</span>
										<span>From Hospitable</span>
									</div>
									<dl>
										{#each changes as change (change.label)}
											<div>
												<dt>{change.label}</dt>
												<dd class="before"><span class="sr">Now: </span>{change.before}</dd>
												<dd><span class="sr">Changes to: </span>{change.after}</dd>
											</div>
										{/each}
									</dl>
									{#if changes.some((change) => change.label === NIGHTLY_PRICE_LABEL)}
										<p class="note">
											This price is the middle of your open nights in Hospitable for the next 90
											days.
										</p>
									{/if}
								{:else}
									<p class="note">The details already match.</p>
								{/if}
								<p class="note">Photos: {photoPlan(listing.details, place.details)}</p>
								<Checkbox
									checked={chosen.includes(place.id)}
									disabled={busy}
									onchange={(on: boolean) => {
										toggle(place.id, on);
									}}
								>
									Overwrite this listing
								</Checkbox>
							{/if}
						</li>
					{/each}
				</ul>
				<div class="go">
					{#if message}<p class="problem" role="alert">{message}</p>{/if}
					<Button
						variant="dark"
						fullWidth
						loading={busy}
						disabled={pairs.length === 0}
						onclick={overwrite}
					>
						{syncLabel(pairs.length)}
					</Button>
					<p class="note">You cannot undo this.</p>
				</div>
			{/if}
		{:else}
			{#if message}<p class="problem" role="alert">{message}</p>{/if}
			<ul>
				{#each outcomes as outcome (outcome.propertyId)}
					<li class="card">
						<strong>{placesById.get(outcome.propertyId)?.name ?? 'Place'}</strong>
						<span class="note" role="status">{resultNote(outcome)}</span>
					</li>
				{/each}
			</ul>
			<Button variant="dark" fullWidth href={resolve('/hosting/listings')}>See your listings</Button
			>
		{/if}
	</div>
</PageShell>

<style>
	.flow,
	form,
	.go {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.loading {
		display: flex;
		justify-content: center;
		padding: 48px 0;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.note {
		color: var(--bg-ink-3);
		font-size: 13px;
		line-height: 1.45;
	}
	.problem {
		color: var(--bg-error);
	}
	.warning {
		padding: 12px;
		border-radius: var(--bg-radius-nested);
		background: var(--bg-card);
		color: var(--bg-ink);
		font-size: 14px;
	}
	ol {
		margin: 0;
		padding-left: 20px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		overflow-wrap: anywhere;
	}
	.place {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.place img {
		flex: 0 0 auto;
		border-radius: 10px;
		object-fit: cover;
	}
	.what {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.match {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	select {
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: 10px 12px;
		border: 0;
		border-radius: var(--bg-radius-input);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}
	select:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	dl {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
	}
	.sides,
	dl > div {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 4px 16px;
	}
	dt {
		grid-column: 1 / -1;
		color: var(--bg-ink-3);
		font-size: 13px;
	}
	dd {
		max-height: 160px;
		margin: 0;
		overflow-y: auto;
		font-size: 14px;
		line-height: 1.45;
		white-space: pre-line;
	}
	.before {
		color: var(--bg-ink-3);
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.tally {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
</style>
