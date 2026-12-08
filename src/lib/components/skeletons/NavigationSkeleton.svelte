<script lang="ts">
	import { navigating } from '$app/state';
	import ListingPageSkeleton from '#lib/components/skeletons/ListingPageSkeleton.svelte';
	import ProfileSkeleton from '#lib/components/skeletons/ProfileSkeleton.svelte';

	const SHOW_AFTER_MS = 150;

	const target = $derived.by(() => {
		const next = navigating.to;
		if (!next || next.url.pathname === navigating.from?.url.pathname) return null;
		if (next.route.id === '/stays/[id]') return 'listing';
		if (next.route.id === '/users/[id]') return 'profile';
		return null;
	});

	let shown = $state<'listing' | 'profile' | null>(null);

	$effect(() => {
		const wanted = target;
		if (!wanted) {
			shown = null;
			return;
		}
		const timer = setTimeout(() => {
			shown = wanted;
		}, SHOW_AFTER_MS);
		return () => {
			clearTimeout(timer);
		};
	});
</script>

{#if shown}
	<div class={['cover', shown]}>
		{#if shown === 'listing'}
			<ListingPageSkeleton />
		{:else}
			<div class="profile-page"><ProfileSkeleton /></div>
		{/if}
	</div>
{/if}

<style>
	.cover {
		position: fixed;
		inset: 0;
		z-index: 25;
		overflow: hidden;
		background: var(--bg-ground);
	}
	.cover.listing {
		top: 80px;
	}
	.profile-page {
		padding: 8px var(--bg-page-x) 64px;
	}
	@media (max-width: 720px) {
		.cover.listing {
			top: 0;
			z-index: 51;
		}
	}
</style>
