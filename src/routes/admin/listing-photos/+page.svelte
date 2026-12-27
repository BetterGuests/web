<script lang="ts">
	import { onMount } from 'svelte';
	import {
		approvePhoto,
		listWaitingPhotos,
		refusePhoto,
		type RefusalReason,
		type WaitingPhoto
	} from '#lib/api/photoReviews.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const REASONS: readonly { value: RefusalReason; label: string }[] = [
		{ value: 'unrelated', label: 'Does not show the place' },
		{ value: 'contact_details', label: 'Contact or payment details' },
		{ value: 'personal_information', label: 'Private information' },
		{ value: 'explicit', label: 'Nudity or sexual content' },
		{ value: 'violent', label: 'Violence or weapons' },
		{ value: 'hateful', label: 'Hateful content' }
	];

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let photos = $state<WaitingPhoto[]>([]);
	let busyId = $state('');
	let refusing = $state<WaitingPhoto | null>(null);
	let choosing = $state(false);

	async function load() {
		phase = 'loading';
		try {
			photos = await listWaitingPhotos();
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	async function decide(photo: WaitingPhoto, send: () => Promise<void>) {
		if (busyId) return;
		busyId = photo.id;
		try {
			await send();
			photos = photos.filter((waiting) => waiting.id !== photo.id);
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busyId = '';
		}
	}

	function refuse(reason: RefusalReason) {
		const photo = refusing;
		choosing = false;
		if (photo) void decide(photo, () => refusePhoto(photo.id, reason));
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Photos to check" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div aria-busy="true" aria-label="Loading photos">
			<Skeleton height="220px" radius="var(--bg-radius-card)" />
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/house.webp"
			title="We could not load the photos"
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if photos.length === 0}
		<ProfileEmpty image="/icons/house.webp" title="No photos to check" />
	{:else}
		<p class="lede">
			Our photo check was not sure about these. Approve photos that show the place and are safe.
		</p>
		<ul>
			{#each photos as photo (photo.id)}
				<li>
					<a href={photo.url} target="_blank" rel="noreferrer external">
						<img src={photo.url} alt={`Waiting photo for ${photo.listingTitle}`} loading="lazy" />
					</a>
					<strong>{photo.listingTitle}</strong>
					<span>{photo.city}</span>
					{#if photo.own}
						<span>This is your place, so another admin must check it.</span>
					{:else}
						<div class="actions">
							<Button
								variant="approve"
								size="sm"
								loading={busyId === photo.id}
								disabled={busyId !== ''}
								onclick={() => void decide(photo, () => approvePhoto(photo.id))}>Approve</Button
							>
							<Button
								variant="deny"
								size="sm"
								disabled={busyId !== ''}
								onclick={() => {
									refusing = photo;
									choosing = true;
								}}>Refuse</Button
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</DashboardPage>

<Modal bind:open={choosing} narrow title="Why can’t we use it?">
	<div class="reasons">
		{#each REASONS as reason (reason.value)}
			<Button
				variant="secondary"
				size="md"
				fullWidth
				onclick={() => {
					refuse(reason.value);
				}}>{reason.label}</Button
			>
		{/each}
	</div>
</Modal>

<style>
	.lede {
		margin: 0 0 20px;
		color: var(--bg-ink-2);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
		gap: 24px 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	img {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 3;
		border-radius: 16px;
		background: var(--bg-sunken);
		object-fit: cover;
	}
	span {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.actions,
	.reasons {
		display: flex;
		gap: 8px;
	}
	.actions {
		margin-top: 6px;
	}
	.reasons {
		flex-direction: column;
	}
</style>
