<script lang="ts">
	import { onMount } from 'svelte';
	import {
		addCalendarFeed,
		getCalendarSync,
		refreshCalendarFeed,
		removeCalendarFeed,
		resetCalendarLink
	} from '#lib/api/calendars.ts';
	import { apiAbsoluteUrl, failureOf } from '#lib/api/api.ts';
	import { Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import {
		dateSpan,
		exportPath,
		feedNote,
		type BlockedDates,
		type CalendarFeed,
		type CalendarSyncOverview
	} from '#lib/stays/calendarSync.ts';
	import { asSentence } from '#lib/stays/pmsImport.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		listingId: string;
		onblocks: (blocks: BlockedDates[]) => void;
	}

	let { listingId, onblocks }: Props = $props();

	let overview = $state<CalendarSyncOverview | null>(null);
	let loading = $state(true);
	let unavailable = $state('');
	let name = $state('');
	let address = $state('');
	let busy = $state('');
	let message = $state('');
	let doomed = $state<CalendarFeed | null>(null);
	let removing = $state(false);
	let resetting = $state(false);
	let copyFailed = $state(false);

	const link = $derived(overview ? apiAbsoluteUrl(exportPath(overview.exportToken)) : '');

	function show(next: CalendarSyncOverview) {
		overview = next;
		onblocks(next.blocks);
	}

	function reasonOf(error: unknown): string {
		const { message: reason } = failureOf(error);
		return reason ? asSentence(reason) : 'That did not go through. Try again.';
	}

	async function load() {
		loading = true;
		unavailable = '';
		try {
			show(await getCalendarSync(listingId));
		} catch (error) {
			unavailable =
				failureOf(error).status === 404 ? 'Calendar sync is not switched on yet.' : reasonOf(error);
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});

	async function run(task: string, work: () => Promise<CalendarSyncOverview>): Promise<boolean> {
		if (busy) return false;
		busy = task;
		message = '';
		try {
			show(await work());
			return true;
		} catch (error) {
			message = reasonOf(error);
			return false;
		} finally {
			busy = '';
		}
	}

	async function add(event: SubmitEvent) {
		event.preventDefault();
		if (!name.trim() || !address.trim()) {
			message = 'Add a name and the calendar link.';
			return;
		}
		if (await run('add', () => addCalendarFeed(listingId, name, address))) {
			name = '';
			address = '';
		}
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(link);
			copyFailed = false;
			showToast('Link copied', { tone: 'info' });
		} catch {
			copyFailed = true;
			message = 'We could not copy it. Select the link and copy it yourself.';
		}
	}

	async function remove() {
		const feed = doomed;
		if (!feed) return;
		if (await run(feed.id, () => removeCalendarFeed(listingId, feed.id))) removing = false;
	}

	async function reset() {
		if (await run('reset', () => resetCalendarLink(listingId))) resetting = false;
	}
</script>

<section class="sync" aria-labelledby="calendar-sync-title">
	<header>
		<h2 id="calendar-sync-title">Calendar sync</h2>
		<p>
			Share booked dates with your other sites. They can take a few hours to pick up changes, so
			check new bookings.
		</p>
	</header>

	{#if loading}
		<Skeleton height="160px" radius="22px" />
	{:else if unavailable}
		<p role="status">{unavailable}</p>
		<Button variant="secondary" size="sm" onclick={load}>Try again</Button>
	{:else if overview}
		{#if overview.conflicts.length > 0}
			<div class="conflicts" role="alert">
				<strong>Check these dates for a double booking</strong>
				<ul>
					{#each overview.conflicts as clash, index (index)}
						<li>{dateSpan(clash)} on {clash.feedName}</li>
					{/each}
				</ul>
			</div>
		{/if}

		<div class="card">
			<h3>1. Give this link to your other sites</h3>
			<p>Anyone with the link can see which dates are booked. Guest names are not in it.</p>
			{#if copyFailed}
				<input
					class="link"
					readonly
					value={link}
					aria-label="Your Better Guests calendar link"
					onfocus={(event) => {
						event.currentTarget.select();
					}}
				/>
			{/if}
			<div class="actions">
				<Button size="sm" onclick={copy}>Copy link</Button>
				<Button
					variant="ghost"
					size="sm"
					onclick={() => {
						resetting = true;
					}}
				>
					Make a new link
				</Button>
			</div>
		</div>

		<div class="card">
			<h3>2. Add their calendar links here</h3>
			<p>We block those dates and check each calendar about every 15 minutes.</p>
			{#if overview.feeds.length > 0}
				<ul class="feeds">
					{#each overview.feeds as feed (feed.id)}
						<li>
							<span class="what">
								<strong>{feed.name}</strong>
								<span class="note" class:failed={feed.lastError}>{feedNote(feed)}</span>
							</span>
							<span class="actions">
								<Button
									variant="secondary"
									size="sm"
									loading={busy === feed.id && !removing}
									disabled={busy !== ''}
									aria-label="Sync {feed.name} now"
									onclick={() => {
										void run(feed.id, () => refreshCalendarFeed(listingId, feed.id));
									}}
								>
									Sync now
								</Button>
								<Button
									variant="ghost"
									size="sm"
									disabled={busy !== ''}
									aria-label="Remove {feed.name}"
									onclick={() => {
										doomed = feed;
										removing = true;
									}}
								>
									Remove
								</Button>
							</span>
						</li>
					{/each}
				</ul>
			{/if}
			<form onsubmit={add} novalidate>
				<TextField label="Name, like Airbnb" maxlength={60} bind:value={name} />
				<TextField label="Calendar link" autocomplete="off" bind:value={address} />
				<Button type="submit" size="sm" loading={busy === 'add'} disabled={busy !== ''}>
					Add calendar
				</Button>
			</form>
		</div>
		{#if message}<p class="error" role="alert">{message}</p>{/if}
	{/if}
</section>

<ConfirmDelete
	bind:open={removing}
	title="Remove calendar"
	message="The dates it blocked open up again."
	confirmLabel="Remove"
	busyLabel="Removing…"
	busy={busy !== ''}
	error={removing ? message : ''}
	onconfirm={remove}
/>

<ConfirmDelete
	bind:open={resetting}
	title="Make a new link"
	message="The old link stops working. Paste the new one into your other sites."
	confirmLabel="Make new link"
	busyLabel="Working…"
	busy={busy !== ''}
	error={resetting ? message : ''}
	onconfirm={reset}
/>

<style>
	.sync,
	.card,
	form,
	header {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.sync {
		max-width: 720px;
	}
	header {
		gap: 4px;
	}
	h2,
	h3,
	p {
		margin: 0;
	}
	h2 {
		font-size: 19px;
		font-weight: 500;
	}
	h3 {
		font-size: 16px;
		font-weight: 600;
	}
	p,
	.note {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.card {
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	form {
		align-items: stretch;
	}
	.link {
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: 0 14px;
		border: 0;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		text-overflow: ellipsis;
	}
	.link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.feeds,
	.conflicts ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.feeds li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 0;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.what {
		display: flex;
		flex: 1 1 220px;
		flex-direction: column;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.failed,
	.error {
		color: var(--bg-error);
	}
	.conflicts {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 14px 16px;
		border-radius: var(--bg-radius-input);
		background: color-mix(in srgb, var(--bg-error) 12%, var(--bg-card));
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
