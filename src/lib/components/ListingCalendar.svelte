<script lang="ts">
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import {
		leadingBlanks,
		localDay,
		monthDays,
		monthTitle,
		shiftMonth,
		type Month
	} from '#lib/stays/hostDashboard.ts';

	interface Props {
		bookings: readonly BookingDetail[];
		blocks: readonly BlockedDates[];
	}

	let { bookings, blocks }: Props = $props();

	const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
	const STATE_LABELS = { free: 'open', held: 'on hold', booked: 'booked', blocked: 'blocked' };

	const now = new Date();
	const today = localDay(now);

	let month = $state<Month>({ year: now.getFullYear(), index: now.getMonth() });

	const days = $derived(monthDays(month, bookings, blocks));
</script>

<div class="calendar">
	<div class="head">
		<button
			type="button"
			class="arrow"
			aria-label="Previous month"
			onclick={() => {
				month = shiftMonth(month, -1);
			}}
		>
			<Icon name="back" size={18} />
		</button>
		<h2 class="month" aria-live="polite">{monthTitle(month)}</h2>
		<button
			type="button"
			class="arrow"
			aria-label="Next month"
			onclick={() => {
				month = shiftMonth(month, 1);
			}}
		>
			<Icon name="chevron" size={18} />
		</button>
	</div>
	<div class="grid" aria-hidden="true">
		{#each WEEKDAYS as weekday (weekday)}
			<span class="weekday">{weekday}</span>
		{/each}
	</div>
	<ol class="grid">
		{#each days as day, index (day.date)}
			<li
				class="day {day.state}"
				class:today={day.date === today}
				style:grid-column-start={index === 0 ? leadingBlanks(month) + 1 : undefined}
				aria-label="{day.date}, {STATE_LABELS[day.state]}"
			>
				<span aria-hidden="true">{day.day}</span>
				{#if day.state !== 'free'}
					<span class="tag" aria-hidden="true">{STATE_LABELS[day.state]}</span>
				{/if}
			</li>
		{/each}
	</ol>
</div>

<style>
	.arrow {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--bg-hairline);
		border-radius: 50%;
		background: var(--bg-card);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.arrow:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.calendar {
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
	.month {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.weekday {
		color: var(--bg-ink-2);
		font-size: 12px;
		text-align: center;
	}
	.day {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		aspect-ratio: 1;
		border: 2px solid transparent;
		border-radius: 12px;
		background: var(--bg-card);
		font-size: 15px;
	}
	.day.held {
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.day.booked {
		background: var(--bg-ink);
		color: var(--bg-ground);
	}
	.day.blocked {
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
		text-decoration: line-through;
	}
	.day.today {
		border-color: var(--bg-accent);
	}
	.tag {
		font-size: 10px;
		white-space: nowrap;
	}
</style>
