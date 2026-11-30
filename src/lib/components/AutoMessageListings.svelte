<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { listHostListings } from '#lib/api/hosting.ts';
	import ListingToolSheet from '#lib/components/ListingToolSheet.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { openFromClick } from '#lib/ui/toolSheet.ts';

	let listings = $state<HostListing[]>([]);
	let failed = $state(false);

	async function load() {
		failed = false;
		try {
			listings = await listHostListings();
		} catch {
			failed = true;
		}
	}

	onMount(() => {
		void load();
	});
</script>

{#if failed}
	<p class="problem" role="alert">
		Automatic messages did not load.
		<button type="button" onclick={() => void load()}>Try again</button>
	</p>
{:else if listings.length > 0}
	<section class="bg-stay-row" aria-labelledby="automatic">
		<h2 id="automatic">Automatic messages</h2>
		<ul class="bg-stay-list listings" use:dragScroll>
			{#each listings as listing (listing.id)}
				<li class="bg-stay-item">
					<a
						href={resolve('/hosting/listings/[listingId]/messages', { listingId: listing.id })}
						draggable="false"
						onclick={(event) => {
							openFromClick(event, { listingId: listing.id, tool: 'messages' });
						}}
					>
						<span class="name">{listing.title}</span>
						<span class="hint">Edit check-in and checkout messages</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<ListingToolSheet />

<style>
	h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
	}
	.listings {
		--stay-column: clamp(200px, 60vw, 240px);
		margin-inline: 0;
		padding-inline: 0;
	}
	a {
		display: flex;
		flex-direction: column;
		gap: 4px;
		box-sizing: border-box;
		height: 100%;
		padding: 16px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink);
		text-decoration: none;
	}
	a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.name {
		overflow: hidden;
		font-size: 16px;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.hint {
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.4;
	}
	.problem {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.problem button {
		padding: 0;
		border: 0;
		background: none;
		color: var(--bg-ink);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
