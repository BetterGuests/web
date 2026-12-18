<script lang="ts">
	import { onMount } from 'svelte';
	import { failureOf } from '#lib/api/api.ts';
	import {
		connectChannex,
		disconnectChannex,
		listChannexConnections,
		openChannexDates
	} from '#lib/api/channex.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { Banner, Button } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import { channexSummary, withConnection, type ChannexConnection } from '#lib/stays/channex.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';

	type Ask = 'replace' | 'disconnect' | 'open';

	const REFRESH_MS = 15_000;
	const COPIED_MS = 2000;

	const QUESTIONS: Record<Ask, { title: string; message: string; confirm: string; busy: string }> =
		{
			replace: {
				title: 'Get a new code?',
				message:
					'The old code stops working right away. Syncing pauses until you paste the new one into your property system.',
				confirm: 'Get new code',
				busy: 'Getting code…'
			},
			disconnect: {
				title: 'Disconnect this listing?',
				message:
					'Prices and dates stop updating. Closed dates stay closed until you open them, so nobody can request a night that is taken elsewhere.',
				confirm: 'Disconnect',
				busy: 'Disconnecting…'
			},
			open: {
				title: 'Open the synced dates?',
				message:
					'Guests can request every date your property system had closed, at your base price. Dates you blocked yourself stay blocked.',
				confirm: 'Open dates',
				busy: 'Opening…'
			}
		};

	let listings = $state<HostListing[]>([]);
	let connections = $state<ChannexConnection[]>([]);
	let available = $state(false);
	let now = $state(Date.now());
	let connecting = $state('');
	let copied = $state('');
	let failure = $state('');

	let asking = $state(false);
	let ask = $state<Ask>('disconnect');
	let askedFor = $state('');
	let answering = $state(false);
	let askFailure = $state('');

	const question = $derived(QUESTIONS[ask]);
	const active = $derived(connections.some((connection) => connection.status !== 'disconnected'));
	const unsettled = $derived(connections.some((connection) => connection.status === 'waiting'));

	function keep(changed: ChannexConnection) {
		connections = withConnection(connections, changed);
		now = Date.now();
	}

	async function refresh() {
		const latest = await listChannexConnections();
		available = latest !== null;
		connections = latest ?? [];
		now = Date.now();
	}

	onMount(async () => {
		try {
			await refresh();
			if (available) listings = await listHostListings();
		} catch (error) {
			failure = failureOf(error).message;
		}
	});

	$effect(() => {
		if (!unsettled) return;
		const timer = setInterval(() => {
			if (document.hidden || connecting || answering) return;
			void refresh().catch(() => undefined);
		}, REFRESH_MS);
		return () => {
			clearInterval(timer);
		};
	});

	async function connect(listingId: string) {
		if (connecting) return;
		connecting = listingId;
		failure = '';
		try {
			keep(await connectChannex(listingId));
		} catch (error) {
			failure = failureOf(error).message;
		} finally {
			connecting = '';
		}
	}

	async function copy(code: string) {
		failure = '';
		try {
			await navigator.clipboard.writeText(code);
			copied = code;
			setTimeout(() => {
				if (copied === code) copied = '';
			}, COPIED_MS);
		} catch {
			failure = 'We couldn’t copy the code. Select it and copy it yourself.';
		}
	}

	function confirm(next: Ask, listingId: string) {
		ask = next;
		askedFor = listingId;
		askFailure = '';
		asking = true;
	}

	async function answer() {
		if (answering) return;
		answering = true;
		askFailure = '';
		try {
			if (ask === 'replace') keep(await connectChannex(askedFor));
			else if (ask === 'disconnect') keep(await disconnectChannex(askedFor));
			else {
				await openChannexDates(askedFor);
				connections = connections.filter((connection) => connection.listingId !== askedFor);
			}
			asking = false;
		} catch (error) {
			askFailure = failureOf(error).message;
		} finally {
			answering = false;
		}
	}
</script>

{#if failure}<Banner tone="error">{failure}</Banner>{/if}
{#if available && listings.length > 0}
	<section class="sync" aria-labelledby="channex-title">
		<header>
			<h3 id="channex-title">Sync with Channex</h3>
			<p>
				If your property system uses Channex, it can keep prices and open dates up to date here. Its
				prices replace any nightly prices you set yourself.
			</p>
			{#if active}
				<p>
					Bookings you approve here are not sent to your property system yet. Block those dates
					there yourself.
				</p>
			{/if}
		</header>
		<ul>
			{#each listings as listing (listing.id)}
				{@const connection = connections.find((entry) => entry.listingId === listing.id)}
				<li>
					<div class="head">
						<div class="name">
							<strong>{listing.title}</strong>
							<span class:attention={connection?.problem} role="status">
								{channexSummary(connection, now)}
							</span>
						</div>
						{#if !connection || connection.status === 'disconnected'}
							<Button
								variant="dark"
								size="sm"
								loading={connecting === listing.id}
								aria-label="{connection ? 'Reconnect' : 'Connect'} {listing.title}"
								onclick={() => connect(listing.id)}
							>
								{connection ? 'Reconnect' : 'Connect'}
							</Button>
						{/if}
					</div>

					{#if connection?.problem}
						<Banner tone="error">{connection.problem}</Banner>
					{/if}

					{#if connection?.status === 'waiting'}
						<ol>
							<li>In your property system, open its Channex channels and add Better Guests.</li>
							<li>Paste this code as the hotel code. Keep it private.</li>
							<li>Match your unit to this listing, then turn the channel on.</li>
						</ol>
						<div class="code">
							<code>{connection.code}</code>
							<Button
								variant="secondary"
								size="sm"
								aria-label="Copy the code for {listing.title}"
								onclick={() => copy(connection.code)}
							>
								{copied === connection.code ? 'Copied' : 'Copy'}
							</Button>
						</div>
					{/if}

					{#if connection && connection.status !== 'disconnected'}
						<div class="actions">
							<Button
								variant="ghost"
								size="sm"
								aria-label="Get a new code for {listing.title}"
								onclick={() => {
									confirm('replace', listing.id);
								}}>New code</Button
							>
							<Button
								variant="ghost"
								size="sm"
								aria-label="Disconnect {listing.title}"
								onclick={() => {
									confirm('disconnect', listing.id);
								}}>Disconnect</Button
							>
						</div>
					{:else if connection}
						<div class="actions">
							<Button
								variant="ghost"
								size="sm"
								aria-label="Open the synced dates for {listing.title}"
								onclick={() => {
									confirm('open', listing.id);
								}}>Open synced dates</Button
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<ConfirmDelete
	bind:open={asking}
	title={question.title}
	message={question.message}
	confirmLabel={question.confirm}
	busyLabel={question.busy}
	busy={answering}
	error={askFailure}
	onconfirm={answer}
/>

<style>
	.sync,
	header {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.sync {
		gap: 16px;
		margin-top: 16px;
	}
	header {
		gap: 4px;
	}
	h3,
	p {
		margin: 0;
	}
	h3 {
		font-size: 17px;
		font-weight: 600;
		line-height: 1.25;
	}
	p,
	.name span,
	ol {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	ul > li {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.name {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.name strong {
		overflow-wrap: anywhere;
		font-size: 15px;
		font-weight: 600;
	}
	.name span.attention {
		color: var(--bg-error);
	}
	ol {
		display: grid;
		gap: 4px;
		margin: 0;
		padding-left: 20px;
	}
	.code {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 10px 10px 14px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
	}
	code {
		min-width: 0;
		overflow-wrap: anywhere;
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 14px;
		user-select: all;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-left: -8px;
	}
</style>
