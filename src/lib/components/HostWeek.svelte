<script lang="ts">
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import DayStay from '#lib/components/DayStay.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import {
		busyDays,
		DAYS_PER_WEEK,
		dayAgenda,
		nextBusyDay,
		weekDayCount,
		weekIndex,
		weekStart
	} from '#lib/stays/agenda.ts';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import { addDays, timelineDays, type Timeline } from '#lib/stays/timeline.ts';

	interface Props {
		timeline: Timeline<BookingDetail>;
		blocks: Readonly<Record<string, readonly BlockedDates[]>>;
		today: string;
	}

	let { timeline, blocks, today }: Props = $props();

	let picked = $state('');
	let strip = $state<HTMLElement>();

	const chosen = $derived(picked || today);
	const stays = $derived(timeline.rows.flatMap((row) => row.bars.map((bar) => bar.stay)));
	const lastDay = $derived(addDays(timeline.firstDay, timeline.dayCount - 1));
	const days = $derived(timelineDays(today, weekDayCount(today, lastDay), today));
	const busy = $derived(busyDays(stays));
	const agenda = $derived(dayAgenda(stays, chosen));
	const blocked = $derived(
		timeline.rows.filter((row) =>
			(blocks[row.listingId] ?? []).some(
				(block) => block.startsOn <= chosen && chosen < block.endsOn
			)
		)
	);
	const sections = $derived(
		[
			{ title: 'Arriving', icon: 'checkin', stays: agenda.arriving },
			{ title: 'Leaving', icon: 'checkout', stays: agenda.leaving },
			{ title: 'Staying', icon: 'bed', stays: agenda.staying }
		].filter((section) => section.stays.length > 0)
	);
	const next = $derived(nextBusyDay(stays, chosen));

	let shownWeek = $state(0);

	const longDate = (date: string, options: Intl.DateTimeFormatOptions) =>
		new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });

	const month = $derived(
		longDate(weekIndex(today, chosen) === shownWeek ? chosen : weekStart(today, shownWeek), {
			month: 'long',
			year: 'numeric'
		})
	);

	const spoken = (date: string) =>
		longDate(date, { weekday: 'long', month: 'long', day: 'numeric' });

	function trackWeek() {
		if (strip) shownWeek = Math.round(strip.scrollLeft / strip.clientWidth);
	}

	function jumpTo(date: string) {
		picked = date;
		strip?.scrollTo({
			left: weekIndex(today, date) * strip.clientWidth,
			behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
		});
	}
</script>

<section class="week" aria-label="Arrivals by day">
	<div class="head">
		<h2 class="month">{month}</h2>
		<p class="counts">
			<span class="count">
				<Icon name="checkin" size={18} />{agenda.arriving.length}
				<span class="hidden">arriving</span>
			</span>
			<span class="count">
				<Icon name="checkout" size={18} />{agenda.leaving.length}
				<span class="hidden">leaving</span>
			</span>
		</p>
	</div>

	<ol class="strip" bind:this={strip} onscroll={trackWeek}>
		{#each days as day, index (day.date)}
			<li class:starts-week={index % DAYS_PER_WEEK === 0}>
				<button
					type="button"
					class="day"
					class:today={day.today}
					aria-pressed={day.date === chosen}
					aria-label="{spoken(day.date)}{busy.has(day.date) ? ', has check-ins or checkouts' : ''}"
					onclick={() => {
						picked = day.date;
					}}
				>
					<span class="number">{String(day.day).padStart(2, '0')}</span>
					<span class="weekday">{day.weekday}</span>
					<span class="mark" class:busy={busy.has(day.date)}>
						{#if day.date === chosen}
							<span class="pointer"><Icon name="chevron" size={14} /></span>
						{/if}
					</span>
				</button>
			</li>
		{/each}
	</ol>

	<div class="agenda" aria-live="polite">
		{#key chosen}
			<div class="sections">
				{#each sections as section (section.title)}
					<section aria-label={section.title}>
						<h3 class="kind"><Icon name={section.icon} size={18} />{section.title}</h3>
						<ul class="list">
							{#each section.stays as stay (stay.id)}
								<DayStay {stay} />
							{/each}
						</ul>
					</section>
				{:else}
					<div class="empty">
						<p>No guests on this day.</p>
						{#if next}
							<button
								type="button"
								class="jump"
								onclick={() => {
									jumpTo(next);
								}}
							>
								Go to {longDate(next, { weekday: 'short', month: 'short', day: 'numeric' })}
							</button>
						{/if}
					</div>
				{/each}
				{#if blocked.length > 0}
					<p class="blocked">Blocked: {blocked.map((row) => row.title).join(', ')}</p>
				{/if}
			</div>
		{/key}
	</div>
</section>

<style>
	.week {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.month,
	.counts,
	.kind,
	.empty p,
	.blocked {
		margin: 0;
	}
	.month {
		color: var(--bg-ink-2);
		font-size: 17px;
		font-weight: 500;
	}
	.counts {
		display: flex;
		gap: 16px;
		padding: 9px 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 16px;
		font-variant-numeric: tabular-nums;
	}
	.count {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.strip {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: calc(100% / 7);
		margin: 0;
		padding: 4px 0 0;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x mandatory;
	}
	.starts-week {
		scroll-snap-align: start;
	}
	.day {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		width: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink-2);
		font: inherit;
		cursor: pointer;
		font-variant-numeric: tabular-nums;
	}
	.number {
		display: grid;
		place-items: center;
		width: min(44px, 100% - 4px);
		height: 46px;
		border-radius: var(--bg-radius-input);
		font-size: 19px;
	}
	.weekday {
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.today .number,
	.today .weekday {
		color: var(--bg-ink);
		font-weight: 700;
	}
	.day[aria-pressed='true'] .number {
		background: var(--bg-card);
		box-shadow:
			inset 0 0 0 1px var(--bg-hairline),
			var(--bg-shadow-rest);
		color: var(--bg-accent-hover);
		font-weight: 700;
	}
	.day[aria-pressed='true'] .weekday {
		color: var(--bg-ink);
	}
	.day:focus-visible .number,
	.jump:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 1px;
	}
	.mark {
		display: grid;
		place-items: center;
		width: 14px;
		height: 14px;
		color: var(--bg-accent);
	}
	.mark.busy:empty::after {
		width: 5px;
		height: 5px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-accent);
		content: '';
	}
	.pointer {
		display: grid;
		rotate: 90deg;
	}
	.sections {
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding-top: 8px;
	}
	.kind {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
		color: var(--bg-ink-2);
		font-size: 16px;
		font-weight: 500;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		padding: 28px 16px;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
	}
	.jump {
		min-height: 44px;
		padding: 0 16px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}
	.blocked {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.number {
			transition:
				background-color var(--bg-card-time) var(--bg-card-ease),
				box-shadow var(--bg-card-time) var(--bg-card-ease);
		}
		.day[aria-pressed='true'] .number {
			animation: pick 420ms var(--bg-card-ease);
		}
		.sections {
			animation: settle var(--bg-card-time) var(--bg-card-ease);
		}
	}
	@keyframes pick {
		35% {
			scale: 0.9 1.1;
		}
		65% {
			scale: 1.07 0.95;
		}
	}
	@keyframes settle {
		from {
			opacity: 0;
			translate: 0 8px;
		}
	}
</style>
