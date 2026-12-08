<script lang="ts">
	import type { PageProps } from './$types';
	import { OtterPullToRefresh } from '#lib/brand/index.ts';
	import Footer from '#lib/components/Footer.svelte';
	import ProfileStaysRow from '#lib/components/ProfileStaysRow.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import WishlistGrid from '#lib/components/WishlistGrid.svelte';
	import type { Stay } from '#lib/stays/types.ts';
	import { loadViewedStays, viewedStays } from '#lib/stays/viewedStays.svelte.ts';
	import { loadWishlists, refreshWishlists, wishlists } from '#lib/stays/wishlists.svelte.ts';

	let { data }: PageProps = $props();

	let stays = $state<Stay[]>([]);
	let staysLoaded = $state(false);
	let featured = $state<Stay[]>([]);

	const staysById = $derived(new Map(stays.map((stay) => [stay.id, stay])));
	const viewedList = $derived(viewedStays.ids.flatMap((id) => staysById.get(id) ?? []));

	$effect(() => {
		let current = true;
		void data.stays.then((loaded) => {
			if (!current) return;
			stays = loaded;
			staysLoaded = true;
		});
		return () => {
			current = false;
		};
	});

	$effect(() => {
		let current = true;
		void data.featured.then((loaded) => {
			if (current) featured = loaded;
		});
		return () => {
			current = false;
		};
	});

	async function reload() {
		await refreshWishlists();
		if (wishlists.failure) throw new Error('Wishlists did not refresh');
	}

	$effect(() => {
		loadWishlists();
		loadViewedStays();
	});
</script>

<svelte:head>
	<title>Wishlists · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell">
	<SiteBarSlot />
	<OtterPullToRefresh onrefresh={reload}>
		<main class="wishlists-page">
			<div class="content">
				<WishlistGrid {stays} loading={!staysLoaded}>
					{#snippet heading()}
						<h1 class="heading">Wishlists</h1>
					{/snippet}
				</WishlistGrid>
				{#if featured.length > 0}
					<ProfileStaysRow id="featured" title="Featured stays" stays={featured} />
				{/if}
				{#if viewedList.length > 0}
					<ProfileStaysRow id="viewed" title="Recently viewed" stays={viewedList} />
				{/if}
			</div>
		</main>
	</OtterPullToRefresh>
	<div class="foot">
		<Footer />
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.shell {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		min-height: 100dvh;
		overflow-x: clip;
	}
	.wishlists-page {
		--site-bar-height: 80px;
		--page-top: 32px;
		box-sizing: border-box;
		width: 100%;
		max-width: 1120px;
		padding: var(--page-top) var(--bg-page-x) 64px;
	}
	.heading {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 32px;
		min-width: 0;
	}
	.foot {
		box-sizing: border-box;
		width: 100%;
		padding: 0 var(--bg-page-x) 16px;
	}
	@media (max-width: 720px) {
		.foot {
			padding: 0;
		}
	}
</style>
