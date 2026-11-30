<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import Icon from '#lib/components/Icon.svelte';
	import TimelineStay from '#lib/components/TimelineStay.svelte';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import { daysBetween, spanOf, timelineDays, type Timeline } from '#lib/stays/timeline.ts';

	interface Props {
		timeline: Timeline<BookingDetail>;
		blocks: Readonly<Record<string, readonly BlockedDates[]>>;
		today: string;
	}

	let { timeline, blocks, today }: Props = $props();

	const DAYS_PER_STEP = 7;

	const days = $derived(timelineDays(timeline.firstDay, timeline.dayCount, today));

	const todayIndex = $derived(daysBetween(timeline.firstDay, today));

	let scroller = $state<HTMLElement>();

	const behavior = (): ScrollBehavior =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

	const dayWidth = () => scroller?.querySelector<HTMLElement>('.date')?.offsetWidth ?? 0;

	function step(direction: -1 | 1) {
		scroller?.scrollBy({ left: direction * DAYS_PER_STEP * dayWidth(), behavior: behavior() });
	}

	function showToday(motion: ScrollBehavior) {
		scroller?.scrollTo({ left: (todayIndex - 1) * dayWidth(), behavior: motion });
	}

	onMount(() => {
		showToday('instant');
	});

	const blockedSpans = (listingId: string) =>
		(blocks[listingId] ?? []).flatMap((block) => {
			const span = spanOf(block, timeline.firstDay, timeline.dayCount);
			return span ? [{ ...block, ...span }] : [];
		});
</script>

<section class="timeline" aria-label="Arrivals by listing">
	<div class="controls">
		<button
			type="button"
			class="control"
			aria-label="Earlier dates"
			onclick={() => {
				step(-1);
			}}
		>
			<Icon name="back" size={18} />
		</button>
		<button
			type="button"
			class="control"
			onclick={() => {
				showToday(behavior());
			}}
		>
			Today
		</button>
		<button
			type="button"
			class="control"
			aria-label="Later dates"
			onclick={() => {
				step(1);
			}}
		>
			<Icon name="chevron" size={18} />
		</button>
	</div>

	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="scroller"
		bind:this={scroller}
		tabindex="0"
		role="group"
		aria-label="Dates, scrolls sideways"
		style:--days={timeline.dayCount}
		style:--today={todayIndex}
	>
		<div class="board">
			<div class="line dates" aria-hidden="true">
				<span class="label">Listing</span>
				{#each days as day (day.date)}
					<span class="date" class:today={day.today}>
						<span class="weekday">{day.today ? 'Today' : day.weekday}</span>
						<span class="number">{day.month} {day.day}</span>
					</span>
				{/each}
			</div>
			<span class="now" aria-hidden="true"></span>
			<ul class="rows">
				{#each timeline.rows as row (row.listingId)}
					<li class="line">
						<!-- eslint-disable svelte/no-navigation-without-resolve -->
						<a
							class="label listing"
							href="{resolve('/hosting/calendar')}?listing={encodeURIComponent(row.listingId)}"
							title="Open the calendar for {row.title}"
						>
							<span class="title">{row.title}</span>
							<span class="open"><Icon name="cal" size={16} /></span>
						</a>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
						<div class="track" style:--lanes={row.lanes}>
							{#each blockedSpans(row.listingId) as block (`${block.feedName}:${block.startsOn}:${block.endsOn}`)}
								<span
									class="blocked"
									style:--from={block.from}
									style:--length={block.to - block.from}
								>
									Blocked
								</span>
							{/each}
							<ul class="stays" aria-label="Guests at {row.title}">
								{#each row.bars as bar (bar.stay.id)}
									<TimelineStay {bar} {today} />
								{:else}
									{#if blockedSpans(row.listingId).length === 0}
										<li class="quiet">No guests booked</li>
									{/if}
								{/each}
							</ul>
						</div>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<style>
	.timeline {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	.controls {
		display: flex;
		justify-content: flex-end;
		gap: 6px;
	}
	.control {
		display: grid;
		place-items: center;
		min-width: 36px;
		height: 36px;
		padding: 0 12px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}
	.control:hover {
		border-color: var(--bg-secondary-border-hover);
	}
	.control:focus-visible,
	.scroller:focus-visible,
	.listing:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.scroller {
		--day: 96px;
		--label: 112px;
		--lane-height: 56px;
		--track-pad: 11px;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		border-block: 1px solid var(--bg-hairline);
		scrollbar-width: thin;
		scrollbar-color: var(--bg-clear) transparent;
		font-variant-numeric: tabular-nums;
	}
	@media (min-width: 900px) {
		.scroller {
			--day: 112px;
			--label: 220px;
		}
	}
	.board {
		position: relative;
		width: calc(var(--label) + var(--days) * var(--day));
	}
	.rows,
	.stays {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.line {
		display: flex;
	}
	.rows .line {
		border-top: 1px solid var(--bg-hairline);
	}
	.label {
		position: sticky;
		left: 0;
		z-index: 2;
		display: flex;
		flex: 0 0 var(--label);
		align-items: center;
		box-sizing: border-box;
		min-width: 0;
		padding: 10px 14px 10px 0;
		border-right: 1px solid var(--bg-hairline);
		background: var(--bg-ground);
	}
	.dates .label {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.listing {
		justify-content: space-between;
		gap: 8px;
		color: inherit;
		text-decoration: none;
	}
	.title {
		display: -webkit-box;
		overflow: hidden;
		overflow-wrap: anywhere;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		font-size: 14px;
		font-weight: 600;
		line-height: 1.3;
	}
	.open {
		display: none;
		flex: 0 0 auto;
		color: var(--bg-ink-2);
	}
	.listing:hover .title {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	@media (min-width: 900px) {
		.open {
			display: grid;
		}
	}
	.date {
		display: flex;
		flex: 0 0 var(--day);
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 10px 0;
	}
	.weekday {
		color: var(--bg-ink-2);
		font-size: 12px;
	}
	.number {
		font-size: 15px;
		font-weight: 500;
		white-space: pre;
	}
	.date.today .weekday {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.date.today .number {
		padding: 1px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-accent);
		color: var(--bg-on-accent);
		font-weight: 600;
	}
	.now {
		position: absolute;
		top: 58px;
		bottom: 0;
		left: calc(var(--label) + (var(--today) + 0.5) * var(--day) - 1px);
		width: 2px;
		background: var(--bg-accent);
		pointer-events: none;
	}
	.track {
		position: relative;
		isolation: isolate;
		flex: 0 0 calc(var(--days) * var(--day));
		height: calc(var(--lanes) * var(--lane-height) + 2 * var(--track-pad) - 6px);
		background: repeating-linear-gradient(
			90deg,
			transparent 0 calc(var(--day) - 1px),
			var(--bg-hairline) calc(var(--day) - 1px) var(--day)
		);
	}
	.blocked {
		position: absolute;
		top: var(--track-pad);
		bottom: var(--track-pad);
		left: calc(var(--from) * var(--day) + 2px);
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: calc(var(--length) * var(--day) - 4px);
		padding-inline: 12px;
		overflow: clip;
		border-radius: var(--bg-radius-chip);
		background: repeating-linear-gradient(135deg, var(--bg-sunken) 0 8px, var(--bg-card) 8px 12px);
		color: var(--bg-ink-2);
		font-size: 12px;
	}
	.quiet {
		position: sticky;
		left: calc(var(--label) + 14px);
		width: max-content;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: calc(var(--lane-height) + 2 * var(--track-pad) - 6px);
	}
</style>
