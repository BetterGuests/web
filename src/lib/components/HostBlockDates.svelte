<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { onMount } from 'svelte';
	import { loadBooked } from '#lib/api/availability.ts';
	import { blockDates, getCalendarSync, unblockDates } from '#lib/api/calendars.ts';
	import { failureOf } from '#lib/api/api.ts';
	import { Button } from '#lib/brand/index.ts';
	import RangeCalendar from '#lib/components/RangeCalendar.svelte';
	import type { BookedRange } from '#lib/stays/availability.ts';
	import { isoDay } from '#lib/checkout/tripChange.ts';
	import {
		dateSpan,
		ownBlocks,
		type BlockedDates,
		type CalendarSyncOverview
	} from '#lib/stays/calendarSync.ts';
	import { asSentence } from '#lib/stays/pmsImport.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		listingId: string;
		onblocks?: (blocks: BlockedDates[]) => void;
	}

	let { listingId, onblocks }: Props = $props();

	let start = $state<Date | null>(null);
	let end = $state<Date | null>(null);
	let booked = $state<BookedRange[]>([]);
	let mine = $state<BlockedDates[]>([]);
	let busy = $state('');
	let message = $state('');

	async function readBooked() {
		try {
			booked = await loadBooked(listingId);
		} catch (error) {
			console.warn('Could not load booked dates', error);
		}
	}

	function show(overview: CalendarSyncOverview) {
		mine = ownBlocks(overview.blocks);
		onblocks?.(overview.blocks);
	}

	function reasonOf(error: unknown): string {
		const { message: reason } = failureOf(error);
		return reason ? asSentence(reason) : 'That did not go through. Try again.';
	}

	async function run(task: string, work: () => Promise<CalendarSyncOverview>, done: string) {
		if (busy) return;
		busy = task;
		message = '';
		try {
			show(await work());
			start = null;
			end = null;
			showToast(done, { tone: 'info' });
			await readBooked();
		} catch (error) {
			message = reasonOf(error);
		} finally {
			busy = '';
		}
	}

	function block() {
		if (!start || !end) return;
		const [from, to] = [isoDay(start), isoDay(end)];
		void run('block', () => blockDates(listingId, from, to), 'Dates blocked');
	}

	onMount(() => {
		void readBooked();
		getCalendarSync(listingId)
			.then(show)
			.catch((error: unknown) => {
				message = reasonOf(error);
			});
	});
</script>

<section class="blocker" aria-label="Block dates">
	<header>
		<h2>Block dates</h2>
		<p>Pick the first night, then the day it opens again. No charge.</p>
	</header>
	<RangeCalendar bind:start bind:end {booked} monthCount={1} />
	<ErrorToast {message} />
	{#if mine.length > 0}
		<ul>
			{#each mine as span (span.id)}
				<li>
					<span>{dateSpan(span)}</span>
					<Button
						variant="ghost"
						size="sm"
						loading={busy === span.id}
						disabled={!!busy}
						aria-label="Unblock {dateSpan(span)}"
						onclick={() => {
							void run(
								span.id ?? '',
								() => unblockDates(listingId, span.id ?? ''),
								'Dates open again'
							);
						}}
					>
						Unblock
					</Button>
				</li>
			{/each}
		</ul>
	{/if}
	<div class="confirm">
		<Button
			fullWidth
			loading={busy === 'block'}
			disabled={!start || !end || !!busy}
			onclick={block}
		>
			Block these dates
		</Button>
	</div>
</section>

<style>
	.blocker {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
		font-family: var(--bg-sans);
	}
	.confirm {
		position: sticky;
		bottom: 0;
		margin-top: auto;
		padding-top: 8px;
		background: var(--bg-card);
	}
	h2,
	p,
	ul {
		margin: 0;
	}
	h2 {
		font-size: 18px;
		font-weight: 600;
	}
	p {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	ul {
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		font-size: 15px;
	}
</style>
