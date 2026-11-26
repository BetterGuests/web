<script lang="ts">
	import type { ContributionGrid } from '#lib/admin/contributions.ts';

	interface Props {
		grid: ContributionGrid;
		noun: string;
	}

	let { grid, noun }: Props = $props();

	const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
	const LEVELS = [0, 1, 2, 3, 4] as const;
	const LABEL_COLUMN = 1;
	const MONTH_ROW = 1;
	const dayLabel = new Intl.DateTimeFormat('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		timeZone: 'UTC'
	});

	function describe(date: string, count: number): string {
		const when = dayLabel.format(new Date(`${date}T00:00:00Z`));
		if (count === 0) return `No ${noun} on ${when}`;
		return `${count} ${count === 1 ? noun.replace(/s$/, '') : noun} on ${when}`;
	}
</script>

<div class="wrap">
	<div class="graph" style:--weeks={grid.weeks.length} role="grid" aria-label="{noun} per day">
		{#each grid.months as month (month.week)}
			<span
				class="month"
				aria-hidden="true"
				style:grid-row={MONTH_ROW}
				style:grid-column="{month.week + LABEL_COLUMN + 1} / span 3">{month.label}</span
			>
		{/each}
		{#each WEEKDAY_LABELS as label, day (day)}
			<span
				class="weekday"
				aria-hidden="true"
				style:grid-row={day + MONTH_ROW + 1}
				style:grid-column={LABEL_COLUMN}>{label}</span
			>
		{/each}
		{#each grid.weeks as week, weekIndex (weekIndex)}
			{#each week as cell, day (day)}
				{#if cell}
					<span
						class="cell"
						data-level={cell.level}
						role="gridcell"
						style:grid-row={day + MONTH_ROW + 1}
						style:grid-column={weekIndex + LABEL_COLUMN + 1}
						title={describe(cell.date, cell.count)}
						aria-label={describe(cell.date, cell.count)}
					></span>
				{/if}
			{/each}
		{/each}
	</div>
	<div class="legend" aria-hidden="true">
		<span>Less</span>
		{#each LEVELS as level (level)}
			<span class="cell" data-level={level}></span>
		{/each}
		<span>More</span>
	</div>
</div>

<style>
	.wrap {
		--level-0: var(--bg-sunken);
		--level-1: color-mix(in srgb, var(--live, #23a55a) 30%, var(--bg-sunken));
		--level-2: color-mix(in srgb, var(--live, #23a55a) 55%, var(--bg-sunken));
		--level-3: color-mix(in srgb, var(--live, #23a55a) 80%, var(--bg-sunken));
		--level-4: var(--live, #23a55a);
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
		color: var(--bg-ink-3);
		font-size: 11px;
	}
	.graph {
		display: grid;
		grid-template-columns: max-content repeat(var(--weeks), minmax(8px, 1fr));
		grid-template-rows: 16px;
		grid-auto-rows: auto;
		gap: 3px;
		overflow-x: auto;
	}
	.month {
		align-self: end;
		white-space: nowrap;
	}
	.weekday {
		align-self: center;
		padding-right: 6px;
		line-height: 1;
	}
	.cell {
		display: block;
		aspect-ratio: 1;
		border-radius: 2px;
		background: var(--level-0);
	}
	.cell[data-level='1'] {
		background: var(--level-1);
	}
	.cell[data-level='2'] {
		background: var(--level-2);
	}
	.cell[data-level='3'] {
		background: var(--level-3);
	}
	.cell[data-level='4'] {
		background: var(--level-4);
	}
	.legend {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 3px;
	}
	.legend .cell {
		width: 11px;
	}
	.legend span:first-child {
		margin-right: 4px;
	}
	.legend span:last-child {
		margin-left: 4px;
	}
</style>
