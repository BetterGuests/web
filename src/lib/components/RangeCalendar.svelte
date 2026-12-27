<script lang="ts">
	import {
		isBookedNight,
		isUnavailable,
		nextSelection,
		type BookedRange
	} from '#lib/stays/availability.ts';
	import { buildMonth } from '#lib/stays/calendar.ts';
	import { NO_RULES, calendarNote, dayMinimum, type StayRules } from '#lib/stays/stayRules.ts';
	import type { MonthGrid } from '#lib/stays/types.ts';

	interface Props {
		start?: Date | null;
		end?: Date | null;
		oncomplete?: () => void;
		stacked?: boolean;
		booked?: readonly BookedRange[];
		rules?: StayRules;
		locked?: boolean;
		monthCount?: number;
	}

	let {
		start = $bindable(null),
		end = $bindable(null),
		oncomplete,
		stacked = false,
		booked = [],
		rules = NO_RULES,
		locked = false,
		monthCount = 2
	}: Props = $props();

	const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
	const today = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
	const floor = new Date(today.getFullYear(), today.getMonth(), 1);

	const anchor = start ?? today;
	let viewYear = $state(anchor.getFullYear());
	let viewMonth = $state(anchor.getMonth());

	const months = $derived(
		Array.from({ length: monthCount }, (_, index) => buildMonth(viewYear, viewMonth + index))
	);
	const STACK_MONTHS = 12;
	const stackedMonths = $derived(
		Array.from({ length: STACK_MONTHS }, (_, index) =>
			buildMonth(today.getFullYear(), today.getMonth() + index)
		)
	);
	const note = $derived(locked ? '' : calendarNote(rules, start));
	const atFloor = $derived(viewYear === floor.getFullYear() && viewMonth === floor.getMonth());

	function shiftMonth(delta: number) {
		const next = new Date(viewYear, viewMonth + delta, 1);
		if (next < floor) return;
		viewYear = next.getFullYear();
		viewMonth = next.getMonth();
	}

	function pickDay(day: Date) {
		if (locked) return;
		const next = nextSelection(day, { start, end }, booked, rules);
		if (next.start === start && next.end === end) return;
		start = next.start;
		end = next.end;
		if (end) oncomplete?.();
	}

	function dayKind(day: Date) {
		if (start?.getTime() === day.getTime()) return 'start';
		if (end?.getTime() === day.getTime()) return 'end';
		if (start && end && day > start && day < end) return 'between';
		return 'none';
	}
</script>

{#snippet cells(month: MonthGrid)}
	{#each month.cells as day, index (index)}
		{#if day}
			{@const kind = dayKind(day)}
			{@const taken =
				!locked && kind === 'none' && isUnavailable(day, { start, end }, booked, rules)}
			{@const booking = taken && isBookedNight(day, booked)}
			{@const leaving = start && !end && day > start}
			{@const minimum = locked || booking || leaving ? '' : dayMinimum(day, rules)}
			<div class="daycell {kind}" class:ranged={end && kind !== 'none'}>
				<button
					type="button"
					class="day {kind}"
					disabled={locked ? kind === 'none' && day < today : day < today || taken}
					aria-disabled={locked || undefined}
					aria-pressed={kind !== 'none'}
					title={minimum || undefined}
					aria-label={day.toLocaleDateString('en-US', {
						weekday: 'long',
						month: 'long',
						day: 'numeric'
					}) +
						(booking ? ', not available' : taken ? ', not possible for this stay' : '') +
						(minimum ? `, ${minimum}` : '')}
					onclick={() => {
						pickDay(day);
					}}>{day.getDate()}</button
				>
			</div>
		{:else}
			<span></span>
		{/if}
	{/each}
{/snippet}

{#if stacked}
	<div class="stacked">
		<div class="sticky-week" aria-hidden="true">
			{#each WEEKDAYS as weekday, index (index)}
				<span class="weekday">{weekday}</span>
			{/each}
		</div>
		<div class="stack-scroll">
			{#each stackedMonths as month (month.name)}
				<section class="smonth">
					<h3>{month.name}</h3>
					<div class="days">
						{@render cells(month)}
					</div>
				</section>
			{/each}
		</div>
		{#if note}<p class="minimum" role="status">{note}</p>{/if}
	</div>
{:else}
	<div class="months" class:single={monthCount === 1} class:locked>
		{#each months as month, monthIndex (month.name)}
			<div class="month">
				<div class="month-head">
					<button
						type="button"
						class="nav"
						aria-label="Previous month"
						style:visibility={monthIndex === 0 && !atFloor ? 'visible' : 'hidden'}
						onclick={() => {
							shiftMonth(-1);
						}}
					>
						<svg
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg
						>
					</button>
					<span class="month-name">{month.name}</span>
					<button
						type="button"
						class="nav"
						aria-label="Next month"
						style:visibility={monthIndex === months.length - 1 ? 'visible' : 'hidden'}
						onclick={() => {
							shiftMonth(1);
						}}
					>
						<svg
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg
						>
					</button>
				</div>
				<div class="days">
					{#each WEEKDAYS as weekday, index (index)}
						<span class="weekday">{weekday}</span>
					{/each}
					{@render cells(month)}
				</div>
			</div>
		{/each}
	</div>
	{#if note}<p class="minimum" role="status">{note}</p>{/if}
{/if}

<style>
	.minimum {
		flex: none;
		margin: 12px 0 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.4;
	}
	.months {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--cal-gap, 32px);
	}
	.months.single {
		grid-template-columns: minmax(0, 1fr);
	}
	.locked .day {
		cursor: default;
	}
	.locked .day:hover:not(.start):not(.end) {
		background: transparent;
		box-shadow: none;
	}
	.month {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.month-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: var(--cal-head, 44px);
	}
	.month-name {
		font-size: var(--cal-title, 16px);
		font-weight: 500;
	}
	.nav {
		transition:
			background-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--cal-nav, 44px);
		height: var(--cal-nav, 44px);
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.days {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		row-gap: 2px;
	}
	.weekday {
		display: flex;
		align-items: center;
		justify-content: center;
		height: var(--cal-weekday, 28px);
		color: var(--bg-ink-2);
		font-size: var(--cal-text, 13px);
	}
	.daycell {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		height: var(--cal-row, 44px);
	}
	.daycell.between::before,
	.daycell.start.ranged::before,
	.daycell.end::before {
		content: '';
		position: absolute;
		top: 50%;
		height: var(--cal-band, 36px);
		background: var(--bg-sand);
		translate: 0 -50%;
	}
	.daycell.between::before {
		right: 0;
		left: 0;
	}
	.daycell.start.ranged::before {
		right: 0;
		left: 50%;
	}
	.daycell.end::before {
		right: 50%;
		left: 0;
	}
	.day {
		position: relative;
		z-index: 1;
		transition:
			background-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
		width: var(--cal-day, 44px);
		height: var(--cal-day, 44px);
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: var(--cal-text, 15px);
		font-weight: 500;
		cursor: pointer;
	}
	.day.start,
	.day.end {
		background: var(--bg-ink);
		color: var(--bg-ground);
	}
	.day:disabled {
		color: var(--bg-ink-3);
		text-decoration: line-through;
		cursor: not-allowed;
		opacity: 0.5;
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	@media (max-width: 800px) {
		.months {
			grid-template-columns: minmax(0, 1fr);
		}
		.months .month:nth-child(2) {
			display: none;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.day.start,
		.day.end {
			animation: bg-pop var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.day:active:not(:disabled) {
			transform: scale(0.9);
		}
		.day {
			transition-property: transform, background-color, color, box-shadow, opacity;
			transition-duration: var(--spring-bouncy-time), 180ms, 180ms, 180ms, 180ms;
			transition-timing-function:
				var(--spring-bouncy), var(--ease-out), var(--ease-out), var(--ease-out), var(--ease-out);
		}
	}

	.nav {
		transition:
			background-color 220ms var(--ease-out),
			border-color 220ms var(--ease-out),
			color 220ms var(--ease-out),
			box-shadow 220ms var(--ease-out);
	}
	@media (hover: hover) {
		.day:hover:not(:disabled):not(.start):not(.end) {
			background: var(--bg-sunken);
			box-shadow: inset 0 0 0 1.5px var(--bg-ink);
		}
		.nav:hover {
			background: var(--bg-sunken);
		}
	}

	.stacked {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-height: 0;
	}
	.sticky-week {
		display: grid;
		flex: none;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		padding: 4px 0;
		background: var(--bg-card);
	}
	.stack-scroll {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 24px;
		min-height: 0;
		padding: 20px 0 8px;
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: none;
	}
	.stack-scroll::-webkit-scrollbar {
		display: none;
	}
	.smonth {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 8px;
	}
	.smonth h3 {
		margin: 0;
		font-size: var(--cal-title, 17px);
		font-weight: 600;
	}
	.stacked .daycell {
		height: var(--cal-stack-row, 52px);
	}
</style>
