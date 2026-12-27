<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { ApiError } from '#lib/api/api.ts';
	import {
		checkoutQuoteBody,
		parseCheckoutQuote,
		type CheckoutGuests,
		type CheckoutQuoteFetcher,
		type CheckoutStay
	} from '#lib/api/checkoutQuoteParsing.ts';
	import { readBoolean, readNumber, readString } from '#lib/api/json.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import BookingFields from '#lib/components/BookingFields.svelte';
	import HostHandoff from '#lib/components/HostHandoff.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ReserveCard from '#lib/components/ReserveCard.svelte';
	import type { Handoff } from '#lib/stays/handoff.ts';
	import { isoDay } from '#lib/requests/tripChange.ts';

	interface PreviewPlace {
		readonly id: string;
		readonly name: string;
		readonly maxGuests: number;
		readonly petsAllowed: boolean;
	}

	const ROUTE = '/stay-preview/checkout-quote';
	const DAYS_AHEAD = 200;
	const NIGHTS = 3;
	const JSON_HEADERS = { Accept: 'application/json', 'Content-Type': 'application/json' };

	const chosen = page.url.searchParams.get('property') ?? '';

	let place = $state<PreviewPlace | null>(null);
	let leaving = $state<Handoff | null>(null);
	let placeProblem = $state('');
	let start = $state<Date | null>(daysFromToday(DAYS_AHEAD));
	let end = $state<Date | null>(daysFromToday(DAYS_AHEAD + NIGHTS));
	let guests = $state({ adults: 2, children: 0, infants: 0, pets: 0 });

	function leave(stay: CheckoutStay, party: CheckoutGuests) {
		leaving = { stay, guests: party };
	}

	function daysFromToday(days: number): Date {
		const today = new Date();
		return new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
	}

	function placeQuery(id: string): string {
		return id ? `?property=${encodeURIComponent(id)}` : '';
	}

	async function readReply(response: Response): Promise<unknown> {
		const json: unknown = await response.json().catch(() => null);
		if (!response.ok) {
			throw new ApiError(
				response.status,
				readString(json, 'error') || response.statusText,
				readString(json, 'code')
			);
		}
		return json;
	}

	async function send(path: string, init: RequestInit): Promise<unknown> {
		let response: Response;
		try {
			response = await fetch(path, init);
		} catch {
			throw new ApiError(0, 'We could not reach the server.');
		}
		return readReply(response);
	}

	const previewQuote: CheckoutQuoteFetcher = async (listingId, stay, party, { reserve, signal }) =>
		parseCheckoutQuote(
			await send(`${ROUTE}${placeQuery(listingId)}`, {
				method: 'POST',
				headers: JSON_HEADERS,
				body: JSON.stringify(checkoutQuoteBody(stay, party, reserve)),
				signal
			})
		);

	onMount(() => {
		send(`${ROUTE}${placeQuery(chosen)}`, { headers: JSON_HEADERS })
			.then((json) => {
				place = {
					id: readString(json, 'id'),
					name: readString(json, 'name'),
					maxGuests: readNumber(json, 'max_guests', 1),
					petsAllowed: readBoolean(json, 'pets_allowed')
				};
			})
			.catch((error: unknown) => {
				placeProblem =
					error instanceof ApiError && error.status === 404
						? 'This preview needs the dev server and HOSPITABLE_API_TOKEN in .env.'
						: 'We could not load a Hospitable place. Check the token and try again.';
			});
	});
</script>

<PageShell title="Reserve preview" heading={place?.name ?? 'Reserve preview'} column="card">
	<p class="note">
		Dev only. A real Hospitable price from your own token. No guest details leave this computer, and
		nothing is booked unless you pay on the checkout page.
	</p>

	{#if placeProblem}
		<p class="problem" role="alert">{placeProblem}</p>
	{:else if !place}
		<div class="booking" aria-busy="true">
			<Skeleton height="112px" radius="16px" />
			<Skeleton height="18px" width="60%" />
			<Skeleton height="48px" radius="var(--bg-radius-pill)" />
		</div>
	{:else}
		<aside class="booking" aria-label="Book this stay">
			<BookingFields
				bind:start
				bind:end
				bind:guests
				maxGuests={place.maxGuests}
				petsAllowed={place.petsAllowed}
			/>
			{#if leaving}
				<HostHandoff
					listingId={place.id}
					stay={leaving.stay}
					guests={leaving.guests}
					fetchQuote={previewQuote}
				/>
			{:else}
				<ReserveCard
					listingId={place.id}
					startsOn={start ? isoDay(start) : null}
					endsOn={end ? isoDay(end) : null}
					{guests}
					fetchQuote={previewQuote}
					onreserve={leave}
				/>
			{/if}
		</aside>
	{/if}
</PageShell>

<style>
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
	}
	.problem {
		margin: 0;
		color: var(--bg-error);
		font-size: 15px;
		font-weight: 500;
	}
	.booking {
		display: flex;
		flex-direction: column;
		gap: 18px;
		box-sizing: border-box;
		width: 100%;
		max-width: 420px;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		font-size: 15px;
		line-height: 1.4;
	}
</style>
