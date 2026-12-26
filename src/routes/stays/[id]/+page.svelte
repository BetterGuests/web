<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import LostPage from '#lib/components/LostPage.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import StayDetail from '#lib/components/StayDetail.svelte';
	import ListingPageSkeleton from '#lib/components/skeletons/ListingPageSkeleton.svelte';
	import { nextArrival, type StayArrival } from '#lib/stays/stayArrival.ts';
	import { swipeDismiss } from '#lib/ui/swipeDismiss.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let latest = $state.raw<{ id: string; arrival: StayArrival } | null>(null);

	const arrival = $derived.by((): StayArrival | null => {
		if (latest?.id === data.id) return latest.arrival;
		return data.stay ? { kind: 'found', stay: data.stay } : null;
	});

	$effect(() => {
		const { id, stay, arriving } = data;
		if (!arriving) return;
		let current = true;
		void arriving.then((arrived) => {
			if (!current) return;
			const booking = page.url.searchParams.get('booking');
			if (arrived.kind === 'missing' && booking) {
				void goto(resolve('/trips/[id]', { id: booking }), { replace: true });
				return;
			}
			latest = { id, arrival: nextArrival(stay, arrived) };
		});
		return () => {
			current = false;
		};
	});

	function goBack() {
		if (window.history.length > 1) window.history.back();
		else window.location.assign('/');
	}
</script>

{#if !arrival}
	<div class="arriving" {@attach swipeDismiss({ ondismiss: goBack, page: true })}>
		<SiteBarSlot hideOnMobile back />
		<button class="back" type="button" aria-label="Back" onclick={goBack}>
			<Icon name="back" size={20} />
		</button>
		<ListingPageSkeleton />
	</div>
{:else if arrival.kind === 'found'}
	{#key data.id}
		<StayDetail stay={arrival.stay} reviews={data.reviews} onback={goBack} />
	{/key}
{:else if arrival.kind === 'missing'}
	<LostPage />
{:else}
	<main class="problem">
		<ProblemScreen error={arrival.error} />
	</main>
{/if}

<svelte:head>
	{#if !arrival}
		<title>Better Guests</title>
	{/if}
</svelte:head>

<style>
	.arriving {
		min-height: 100dvh;
		background: var(--bg-ground);
	}
	.problem {
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
		background: var(--bg-ground);
		color: var(--bg-ink);
	}
	.back {
		display: none;
	}
	@media (max-width: 720px) {
		.back {
			position: absolute;
			top: calc(12px + env(safe-area-inset-top));
			left: 16px;
			z-index: 1;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 40px;
			height: 40px;
			padding: 0;
			border: 1px solid rgba(255, 255, 255, 0.14);
			border-radius: var(--bg-radius-pill);
			background: rgba(31, 27, 22, 0.42);
			color: #faf8f3;
			cursor: pointer;
		}
		.back:focus-visible {
			outline: 2px solid var(--bg-focus);
			outline-offset: 2px;
		}
	}
</style>
