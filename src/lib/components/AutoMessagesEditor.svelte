<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		deleteAutoMessage,
		getAutoMessages,
		saveAutoMessage,
		type AutoMessage,
		type AutoMessageOverview
	} from '#lib/api/autoMessages.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { getArrivalGuide } from '#lib/api/stays.ts';
	import AutoMessageCard from '#lib/components/AutoMessageCard.svelte';
	import AutoMessageIdea from '#lib/components/AutoMessageIdea.svelte';
	import AutoMessageOverlay from '#lib/components/AutoMessageOverlay.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import FormSkeleton from '#lib/components/FormSkeleton.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import { overviewAfter, withSaved, withoutMessage } from '#lib/stays/autoMessageOverview.ts';
	import {
		doorCodeCoverage,
		firstSavedGuide,
		type Coverage
	} from '#lib/stays/autoMessageCoverage.ts';
	import { iconFor, remainingIdeas } from '#lib/stays/autoMessageIdeas.ts';
	import {
		MAX_AUTO_MESSAGES,
		triggerLabel,
		type AutoMessageDraft,
		type FillValues
	} from '#lib/stays/autoMessages.ts';
	import { formatClock } from '#lib/trips/trips.ts';
	import type { ArrivalGuide } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Editing {
		key: string;
		id?: string;
		draft: AutoMessageDraft;
	}

	interface Props {
		listingId: string | null;
	}

	let { listingId }: Props = $props();

	const EMPTY_GUIDE: ArrivalGuide = {
		listingTitle: '',
		saved: false,
		checkInTime: '15:00',
		checkOutTime: '11:00',
		timeZone: '',
		entryInstructions: '',
		entryCode: '',
		wifiName: '',
		wifiPassword: '',
		checkoutInstructions: ''
	};

	let overview = $state<AutoMessageOverview | null>(null);
	let guide = $state<ArrivalGuide | null>(null);
	let title = $state('');
	let coverage = $state<Coverage>();
	let editing = $state<Editing | null>(null);
	let failed = $state(false);
	let failure = $state<unknown>(null);
	let saving = $state(false);
	let confirming = $state(false);
	let deleting = $state(false);
	let deleteError = $state('');
	let saveProblem = $state('');
	let list = $state<HTMLElement>();

	const room = $derived((overview?.messages.length ?? 0) < MAX_AUTO_MESSAGES);
	const ideas = $derived(remainingIdeas(overview?.messages ?? []));
	const preview = $derived<FillValues>({
		'{guest_name}': 'Alex',
		'{listing_title}': title,
		'{check_in_time}': formatClock(guide?.checkInTime ?? ''),
		'{check_out_time}': formatClock(guide?.checkOutTime ?? ''),
		'{entry_instructions}': guide?.entryInstructions ?? '',
		'{entry_code}': guide?.entryCode ?? '',
		'{wifi_name}': guide?.wifiName ?? '',
		'{wifi_password}': guide?.wifiPassword ?? '',
		'{checkout_instructions}': guide?.checkoutInstructions ?? ''
	});

	async function load() {
		failed = false;
		try {
			if (listingId) {
				[overview, guide] = await Promise.all([
					getAutoMessages(listingId),
					getArrivalGuide(listingId)
				]);
				title = overview.listingTitle;
				return;
			}
			const [loaded, listings] = await Promise.all([getAutoMessages(null), listHostListings()]);
			const guides = await Promise.all(
				listings.map((listing) => getArrivalGuide(listing.id).catch(() => null))
			);
			coverage = doorCodeCoverage(listings, guides);
			title = listings[0]?.title ?? '';
			guide = firstSavedGuide(guides) ?? EMPTY_GUIDE;
			overview = loaded;
		} catch (error) {
			failure = error;
			failed = true;
		}
	}

	function edit(key: string, source: AutoMessageDraft, id?: string) {
		saveProblem = '';
		editing = {
			key,
			id,
			draft: {
				name: source.name,
				trigger: source.trigger,
				body: source.body,
				private: source.private,
				enabled: source.enabled
			}
		};
	}

	function editSaved(message: AutoMessage) {
		edit(message.id, message, message.id);
	}

	function writeOwn() {
		edit('new', {
			name: '',
			trigger: 'before_check_in',
			body: '',
			private: true,
			enabled: true
		});
	}

	async function apply(change: Parameters<typeof overviewAfter>[1]) {
		if (!overview) return;
		overview = await overviewAfter(overview, change, () => getAutoMessages(listingId));
	}

	async function focusCard(messageId: string) {
		await tick();
		list?.querySelector<HTMLElement>(`[data-message="${CSS.escape(messageId)}"] button`)?.focus();
	}

	async function save() {
		if (!editing || saving) return;
		saving = true;
		saveProblem = '';
		try {
			const saved = await saveAutoMessage(listingId, editing.draft, editing.id);
			await apply(withSaved(saved));
			editing = null;
			showToast('Message saved.', { tone: 'info' });
			await focusCard(saved.id);
		} catch (error) {
			saveProblem = toastMessage(error);
		} finally {
			saving = false;
		}
	}

	function askToDelete() {
		deleteError = '';
		confirming = true;
	}

	async function remove() {
		const messageId = editing?.id;
		if (!messageId) return;
		deleting = true;
		deleteError = '';
		try {
			await deleteAutoMessage(listingId, messageId);
			confirming = false;
			editing = null;
			await apply(withoutMessage(messageId));
			await tick();
			list?.querySelector<HTMLElement>('button')?.focus();
		} catch (error) {
			deleteError = toastMessage(error);
		} finally {
			deleting = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

{#if failed}
	<ProblemScreen error={failure} onretry={load} />
{:else if !overview || !guide}
	<FormSkeleton />
{:else}
	{#if listingId && !guide.saved}
		<p class="meta">
			Messages with codes or entry steps wait until you save your
			<a href={resolve('/hosting/listings/[listingId]/arrival', { listingId })}>check-in details</a
			>.
		</p>
	{/if}
	{#if overview.messages.length > 0}
		<section class="bg-stay-row" aria-labelledby="yours">
			<h2 id="yours">Your messages</h2>
			<ul class="bg-stay-list" bind:this={list} use:dragScroll>
				{#each overview.messages as message (message.id)}
					<li class="bg-stay-item" data-message={message.id}>
						<AutoMessageCard
							{message}
							status={message.enabled ? 'On' : 'Off'}
							onclick={() => {
								editSaved(message);
							}}
						/>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	{#if room}
		<section class="bg-stay-row" aria-labelledby="add">
			<h2 id="add">Add a message</h2>
			{#if overview.suggestions.length > 0}
				<h3 id="moments">Along the stay</h3>
				<ul class="ideas" aria-labelledby="moments">
					{#each overview.suggestions as suggestion (suggestion.trigger)}
						<li>
							<AutoMessageIdea
								icon={iconFor(suggestion)}
								name={suggestion.name}
								hint={triggerLabel(suggestion.trigger)}
								onclick={() => {
									edit(suggestion.trigger, suggestion);
								}}
							/>
						</li>
					{/each}
				</ul>
			{/if}
			<h3 id="asked">Guests often ask</h3>
			<ul class="ideas" aria-labelledby="asked">
				{#each ideas as idea (idea.name)}
					<li>
						<AutoMessageIdea
							icon={idea.icon}
							name={idea.name}
							hint={idea.hint}
							onclick={() => {
								edit(idea.name, idea);
							}}
						/>
					</li>
				{/each}
				<li class="own">
					<CreateCard label="Write your own" onclick={writeOwn} />
				</li>
			</ul>
		</section>
	{/if}
{/if}

<AutoMessageOverlay
	{editing}
	{preview}
	{coverage}
	{saving}
	problem={saveProblem}
	onsave={() => void save()}
	ondelete={askToDelete}
	onclose={() => (editing = null)}
/>

<ConfirmDelete
	bind:open={confirming}
	title="Delete this message?"
	message="Guests who already got it keep it. Nobody else will get it."
	busy={deleting}
	error={deleteError}
	onconfirm={() => void remove()}
/>

<style>
	.meta {
		max-width: 640px;
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.meta a {
		color: inherit;
		font-weight: 600;
	}
	h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
	}
	.bg-stay-row {
		gap: 24px;
	}
	h3 {
		margin: 0 0 -8px;
		color: var(--bg-ink-2);
		font-size: 14px;
		font-weight: 600;
	}
	.bg-stay-list {
		--stay-column: clamp(240px, 24vw, 300px);
		--stay-column-gap: 16px;
		--stay-focus-room: 28px;
		overscroll-behavior-x: auto;
	}
	.ideas {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.own {
		display: flex;
		align-items: stretch;
		--create-card-radius: calc(var(--bg-radius-card) + 2px);
	}
</style>
