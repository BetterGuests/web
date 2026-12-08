<script lang="ts">
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import TripRow from '#lib/components/TripRow.svelte';

	let { trips }: { trips: readonly BookingDetail[] } = $props();

	let open = $state(false);
</script>

<div class="cancelled">
	<button type="button" aria-haspopup="dialog" onclick={() => (open = true)}>
		<Icon name="cal" size={22} />
		<span class="title">Canceled reservations</span>
		<span class="chevron"><Icon name="chevron" size={18} /></span>
	</button>
</div>

<Modal bind:open title="Canceled reservations">
	<TripRow label="Canceled reservations" {trips} />
</Modal>

<style>
	.cancelled {
		padding-top: 20px;
		border-top: 1px solid var(--bg-hairline);
	}
	button {
		display: flex;
		align-items: center;
		gap: 16px;
		width: 100%;
		min-height: 64px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: inherit;
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		text-align: left;
		cursor: pointer;
		user-select: none;
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.title {
		flex: 1;
		min-width: 0;
	}
	.chevron {
		display: flex;
		color: var(--bg-ink-3);
	}
	@media (prefers-reduced-motion: no-preference) {
		button {
			transition: scale var(--bg-hover-time, 200ms) var(--bg-hover-ease, ease-out);
		}
		button:active {
			scale: 0.98;
		}
	}
</style>
