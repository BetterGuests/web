<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { getPendingSubmissions } from '#lib/cashback/cashback.ts';
	import type { PendingSubmission } from '#lib/cashback/types.ts';

	const PREVIEWS = 3;

	let photos = $state<readonly PendingSubmission[]>([]);
	const guests = $derived(new Set(photos.map((photo) => photo.bookingId)).size);

	onMount(() => {
		getPendingSubmissions()
			.then((items) => (photos = items))
			.catch(() => (photos = []));
	});
</script>

{#if photos.length}
	<a class="card" href={resolve('/hosting/reviews-waiting')} aria-labelledby="photos-waiting">
		<span class="stack" aria-hidden="true">
			{#each photos.slice(0, PREVIEWS) as photo (photo.id)}
				<span class="thumb">
					{#if photo.photoUrl}<img src={photo.photoUrl} alt="" />{/if}
				</span>
			{/each}
		</span>
		<span class="text">
			<strong id="photos-waiting">
				{photos.length}
				{photos.length === 1 ? 'photo' : 'photos'} to review
			</strong>
			<span
				>From {guests}
				{guests === 1 ? 'guest' : 'guests'}. Approve them so they get their cash back.</span
			>
		</span>
		<svg
			width="18"
			height="18"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.7"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg
		>
	</a>
{/if}

<style>
	.card {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 16px 18px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink);
		text-decoration: none;
	}
	.card:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.stack {
		display: flex;
		flex: 0 0 auto;
	}
	.thumb {
		width: 44px;
		height: 44px;
		overflow: hidden;
		border: 2px solid var(--bg-card);
		border-radius: 12px;
		background: var(--bg-sunken);
	}
	.thumb + .thumb {
		margin-left: -18px;
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	strong {
		font-size: 16px;
		font-weight: 600;
	}
	.text span {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
</style>
