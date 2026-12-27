<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import RangeCalendar from '#lib/components/RangeCalendar.svelte';
	import type { BookedRange } from '#lib/stays/availability.ts';
	import { NO_RULES, type StayRules } from '#lib/stays/stayRules.ts';

	interface Props {
		open: boolean;
		start: Date | null;
		end: Date | null;
		booked: readonly BookedRange[];
		rules?: StayRules;
		doneLabel?: string;
		problem?: string;
		ondone?: () => void;
	}

	let {
		open = $bindable(false),
		start = $bindable(null),
		end = $bindable(null),
		booked,
		rules = NO_RULES,
		doneLabel = 'Done',
		problem = '',
		ondone
	}: Props = $props();

	function done() {
		open = false;
		ondone?.();
	}
</script>

<Modal bind:open title="Select dates">
	<div class="dates-sheet">
		<RangeCalendar bind:start bind:end {booked} {rules} stacked />
	</div>
	{#if problem}<p class="problem" role="status">{problem}</p>{/if}
	<div class="dates-foot">
		<Button
			variant="ghost"
			size="md"
			onclick={() => {
				start = null;
				end = null;
			}}
		>
			Clear dates
		</Button>
		<Button size="md" disabled={!!problem} onclick={done}>{doneLabel}</Button>
	</div>
</Modal>

<style>
	.dates-sheet {
		display: flex;
		flex-direction: column;
		height: 64dvh;
	}
	.problem {
		margin: 0;
		padding-top: 12px;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-align: center;
	}
	.dates-foot {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding-top: 16px;
	}
</style>
