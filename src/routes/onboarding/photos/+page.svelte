<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { fetchListingSetup, type ListingSetup } from '#lib/api/listingMedia.ts';
	import { listPhotoCopies } from '#lib/api/pms.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import OnboardingShell from '#lib/components/OnboardingShell.svelte';
	import PlacePhotosOverlay from '#lib/components/PlacePhotosOverlay.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import { copyFor, isCopying, placePhotoNote, placePhotoState } from '#lib/stays/photoCopies.ts';
	import { followPhotoCopying, photoCopying } from '#lib/stays/photoCopying.svelte.ts';

	interface Place {
		readonly id: string;
		readonly title: string;
		readonly cover: string;
		readonly count: number;
	}

	const UNAUTHORIZED = 401;
	const JOIN_PATH = '/onboarding/step-1-join';
	const NEXT_PATH = '/onboarding/step-3-list';

	let loading = $state(true);
	let failed = $state(false);
	let places = $state<Place[]>([]);
	let editingId = $state('');

	const refreshed: string[] = [];

	const rows = $derived(
		places.map((place) => {
			const copy = copyFor(photoCopying.copies, place.id);
			return {
				...place,
				state: placePhotoState(place.count, copy),
				note: placePhotoNote(place.count, copy),
				share: copy && copy.total > 0 ? copy.saved / copy.total : 0
			};
		})
	);
	const copying = $derived(rows.some((row) => row.state === 'copying'));
	const missing = $derived(rows.filter((row) => row.state === 'missing').length);
	const editing = $derived(places.find((place) => place.id === editingId));
	const intro = $derived.by(() => {
		if (copying) return 'We are copying your photos. You can leave, and copying continues.';
		if (missing > 0) return 'Some places need more photos before you can publish them.';
		return 'Every place has enough photos.';
	});

	function placeFrom(id: string, setup: ListingSetup): Place {
		return {
			id,
			title: setup.facts.title,
			cover: setup.photos[0]?.url ?? '',
			count: setup.photos.length
		};
	}

	function show(id: string, setup: ListingSetup) {
		places = places.map((place) => (place.id === id ? placeFrom(id, setup) : place));
	}

	async function load() {
		loading = true;
		failed = false;
		try {
			const [listings, copies] = await Promise.all([
				listHostListings(),
				listPhotoCopies().catch(() => [])
			]);
			const drafts = listings.filter((listing) => !listing.published);
			places = await Promise.all(
				drafts.map(async ({ id }) => placeFrom(id, await fetchListingSetup(id)))
			);
			photoCopying.copies = copies;
			const settled = places.every(
				(place) => placePhotoState(place.count, copyFor(copies, place.id)) === 'ready'
			);
			if (settled) {
				await goto(resolve(NEXT_PATH), { replace: true });
				return;
			}
			const asked = page.url.searchParams.get('place') ?? '';
			if (places.some((place) => place.id === asked)) editingId = asked;
		} catch (error) {
			if (failureOf(error).status === UNAUTHORIZED) {
				await goto(resolve(JOIN_PATH), { replace: true });
				return;
			}
			failed = true;
		} finally {
			loading = false;
		}
	}

	async function refresh(id: string) {
		try {
			show(id, await fetchListingSetup(id));
		} catch {
			refreshed.splice(refreshed.indexOf(id), 1);
		}
	}

	$effect(() => {
		if (loading || failed || !untrack(() => isCopying(photoCopying.copies))) return undefined;
		return followPhotoCopying();
	});

	$effect(() => {
		if (loading) return;
		const finished = photoCopying.copies.filter((copy) => copy.done);
		untrack(() => {
			for (const { listingId } of finished) {
				if (refreshed.includes(listingId)) continue;
				refreshed.push(listingId);
				void refresh(listingId);
			}
		});
	});

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Add photos · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<OnboardingShell current="photos">
	{#if loading}
		<Skeleton height="220px" radius="var(--bg-radius-card)" />
	{:else if failed}
		<RetryCard message="We could not load this step." busy={false} onretry={load} />
	{:else}
		<h1>Show your places</h1>
		<p class="intro" role="status">{intro}</p>
		<ul class="places">
			{#each rows as row (row.id)}
				<li class="place">
					<span class="cover">
						<img
							class:house={!row.cover}
							src={row.cover || '/icons/house.webp'}
							alt=""
							width="56"
							height="56"
						/>
					</span>
					<span class="what">
						<strong>{row.title}</strong>
						<span class="note">{row.note}</span>
						{#if row.state === 'copying'}
							<span class="track" aria-hidden="true">
								<span class="fill" style:scale={`${row.share} 1`}></span>
							</span>
						{/if}
					</span>
					{#if row.state !== 'copying'}
						<Button
							variant={row.state === 'missing' ? 'secondary' : 'ghost'}
							size="sm"
							onclick={() => {
								editingId = row.id;
							}}
						>
							{row.state === 'missing' ? 'Add photos' : 'Edit'}
						</Button>
					{/if}
				</li>
			{/each}
		</ul>
		<Button href={resolve(NEXT_PATH)}>Continue</Button>
	{/if}
</OnboardingShell>

{#if editing}
	{#key editing.id}
		<PlacePhotosOverlay
			listingId={editing.id}
			title={editing.title}
			onchange={(setup: ListingSetup) => {
				show(editingId, setup);
			}}
			onclose={() => {
				editingId = '';
			}}
		/>
	{/key}
{/if}

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	h1 {
		margin: 0;
		font-size: clamp(32px, 6vw, 48px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.04em;
	}
	.intro {
		margin: -8px 0 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.45;
	}
	.places {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.place {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 0;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.cover {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 56px;
		height: 56px;
		overflow: hidden;
		border-radius: 12px;
		background: var(--bg-sunken);
	}
	.cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.cover .house {
		width: 60%;
		height: 60%;
		object-fit: contain;
	}
	.what {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.what strong {
		font-size: 16px;
		font-weight: 600;
		line-height: 1.3;
	}
	.note {
		color: var(--bg-ink-2);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.track {
		overflow: hidden;
		height: 4px;
		margin-top: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--bg-accent);
		transform-origin: left;
	}
	@media (prefers-reduced-motion: no-preference) {
		.fill {
			transition: scale 400ms cubic-bezier(0.22, 1, 0.36, 1);
		}
	}
</style>
