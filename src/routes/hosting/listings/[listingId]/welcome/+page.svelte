<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { isSignedIn } from '#lib/api/api.ts';
	import {
		deleteAutoMessage,
		getAutoMessages,
		saveAutoMessage,
		type AutoMessageOverview
	} from '#lib/api/autoMessages.ts';
	import { fetchListingSetup, type ListingSetup } from '#lib/api/listingMedia.ts';
	import { getArrivalGuide } from '#lib/api/stays.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { BrandLoader, Button } from '#lib/brand/index.ts';
	import AutoMessageForm from '#lib/components/AutoMessageForm.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import SummaryCard from '#lib/components/SummaryCard.svelte';
	import { fillIn, triggerLabel, type AutoMessageDraft } from '#lib/stays/autoMessages.ts';
	import { mediaFills } from '#lib/stays/listingBar.ts';
	import {
		STAY_MOMENTS,
		savedFor,
		startingDraft,
		type StayMoment
	} from '#lib/stays/stayMessages.ts';
	import { formatClock } from '#lib/trips/trips.ts';
	import type { ArrivalGuide } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	interface Editing {
		key: StayMoment['key'];
		id?: string;
		draft: AutoMessageDraft;
	}

	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let failure = $state<unknown>(null);
	let setup = $state<ListingSetup | null>(null);
	let overview = $state<AutoMessageOverview | null>(null);
	let guide = $state<ArrivalGuide | null>(null);
	let editing = $state<Editing | null>(null);
	let saving = $state(false);
	let confirming = $state(false);
	let deleting = $state(false);
	let deleteError = $state('');

	const anySaved = $derived(
		STAY_MOMENTS.some((moment) => savedFor(moment, overview?.messages ?? []))
	);
	const preview = $derived({
		'{guest_name}': 'Alex',
		'{listing_title}': overview?.listingTitle ?? '',
		'{check_in_time}': formatClock(guide?.checkInTime ?? ''),
		'{check_out_time}': formatClock(guide?.checkOutTime ?? ''),
		'{entry_instructions}': guide?.entryInstructions ?? '',
		'{entry_code}': guide?.entryCode ?? '',
		'{wifi_name}': guide?.wifiName ?? '',
		'{wifi_password}': guide?.wifiPassword ?? '',
		'{checkout_instructions}': guide?.checkoutInstructions ?? ''
	});

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			[setup, overview, guide] = await Promise.all([
				fetchListingSetup(listingId),
				getAutoMessages(listingId),
				getArrivalGuide(listingId)
			]);
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	function edit(moment: StayMoment) {
		if (!overview) return;
		const saved = savedFor(moment, overview.messages);
		editing = saved
			? { key: moment.key, id: saved.id, draft: { ...saved } }
			: { key: moment.key, draft: startingDraft(moment, overview.suggestions) };
	}

	async function save() {
		if (!editing || saving) return;
		saving = true;
		try {
			await saveAutoMessage(listingId, editing.draft, editing.id);
			overview = await getAutoMessages(listingId);
			editing = null;
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			saving = false;
		}
	}

	async function remove() {
		if (!editing?.id) return;
		deleting = true;
		deleteError = '';
		try {
			await deleteAutoMessage(listingId, editing.id);
			confirming = false;
			editing = null;
			overview = await getAutoMessages(listingId);
		} catch (error) {
			deleteError = toastMessage(error);
		} finally {
			deleting = false;
		}
	}

	function exit() {
		void goto(resolve('/account#listings'));
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Automatic messages · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<ListingTopBar onexit={exit} />
	<main class="content">
		{#if phase === 'loading'}
			<BrandLoader />
		{:else if phase === 'auth'}
			<p class="lede">Log in to edit your listing.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'error' || !overview || !guide}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<h1>Check-in and checkout messages</h1>
			<p class="lede">
				Optional. Each confirmed guest gets these from you automatically. Skip this and add them
				later if you like.
			</p>
			{#each STAY_MOMENTS as moment (moment.key)}
				{@const saved = savedFor(moment, overview.messages)}
				{#if editing?.key === moment.key}
					<AutoMessageForm
						bind:draft={editing.draft}
						{preview}
						saved={Boolean(editing.id)}
						{saving}
						onsave={() => void save()}
						ondelete={() => {
							deleteError = '';
							confirming = true;
						}}
						oncancel={() => (editing = null)}
					/>
				{:else}
					{@const shown = saved ?? startingDraft(moment, overview.suggestions)}
					<SummaryCard
						title={moment.title}
						note="{saved ? (saved.enabled ? 'On' : 'Off') : 'Suggested'} · {triggerLabel(
							shown.trigger
						)}"
						action={saved ? 'Edit' : 'Set up'}
						onedit={() => {
							edit(moment);
						}}
					>
						<p class="message">{fillIn(shown.body, preview)}</p>
					</SummaryCard>
				{/if}
			{/each}
			<p class="lede">
				{guide.saved
					? 'Entry codes, Wi-Fi and steps fill in from your'
					: 'Messages that use entry codes or steps wait until you save your'}
				<a href={resolve('/hosting/listings/[listingId]/arrival', { listingId })}
					>check-in and checkout details</a
				>.
			</p>
		{/if}
	</main>

	{#if phase === 'ready' && setup}
		<div class="dock">
			<ListingStepBar
				fills={mediaFills(setup.photos.length, setup.nightlyCents)}
				label="Automatic messages"
			>
				{#snippet back()}
					<Button
						variant="ghost"
						size="md"
						href={resolve('/hosting/listings/[listingId]/price', { listingId })}>Back</Button
					>
				{/snippet}
				<Button
					variant="primary"
					size="md"
					disabled={!!editing}
					href={editing
						? undefined
						: resolve('/hosting/listings/[listingId]/publish', { listingId })}
				>
					{anySaved ? 'Next' : 'Skip for now'}
				</Button>
			</ListingStepBar>
		</div>
	{/if}
</div>

<ConfirmDelete
	bind:open={confirming}
	title="Delete this message?"
	message="Guests who already got it keep it. Nobody else will get it."
	busy={deleting}
	error={deleteError}
	onconfirm={() => void remove()}
/>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.screen {
		box-sizing: border-box;
		width: 100%;
		max-width: 100%;
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
		padding: 0 var(--bg-page-x);
		overflow-x: clip;
	}
	.screen :global(.listing-bar) {
		margin-inline: calc(-1 * var(--bg-page-x));
		width: auto;
		align-self: stretch;
	}
	.content:has(:global(.state)),
	.content:has(:global(.loader)) {
		flex: 1;
		justify-content: center;
	}
	.dock {
		position: sticky;
		bottom: 0;
		margin: auto calc(-1 * var(--bg-page-x)) 0;
		padding-top: 24px;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
		box-sizing: border-box;
		width: min(100%, 520px);
		margin: 0 auto;
	}
	h1 {
		margin: 4px 0;
		font-family: var(--bg-sans);
		font-size: clamp(26px, 5vw, 36px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.05;
		text-wrap: balance;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.message {
		margin: 0;
		color: var(--bg-ink-2);
		white-space: pre-line;
	}
	.lede a {
		color: var(--bg-ink);
		font-weight: 600;
	}
</style>
