<script lang="ts">
	import StayFiltersPanel from '#lib/components/StayFiltersPanel.svelte';
	import { showDialog } from '#lib/ui/showDialog.ts';
	import type { Stay, StayFilters } from '#lib/stays/types.ts';

	interface Props {
		open: boolean;
		filters: StayFilters;
		stays: readonly Stay[];
		count: number;
	}

	let { open = $bindable(), filters, stays, count }: Props = $props();

	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			showDialog(dialog);
			dialog.querySelector('.dialog-body')?.scrollTo({ top: 0 });
		}
		if (!open && dialog.open) dialog.close();
	});

	function close() {
		open = false;
	}

	function closeFromBackdrop(event: MouseEvent) {
		if (event.target === dialog) close();
	}
</script>

<dialog
	bind:this={dialog}
	class="filters-overlay"
	aria-label="Filters"
	onclose={close}
	onclick={closeFromBackdrop}
>
	<StayFiltersPanel {filters} {stays} {count} onclose={close} />
</dialog>

<style>
	:global(body:has(dialog.filters-overlay[open])) {
		overflow: hidden;
	}
	.filters-overlay {
		position: fixed;
		inset: 0;
		box-sizing: border-box;
		width: min(780px, calc(100% - 32px));
		max-width: none;
		height: min(780px, calc(100% - 64px));
		max-height: none;
		margin: auto;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-floating);
	}
	.filters-overlay::backdrop {
		background: rgba(21, 18, 15, 0.55);
	}
	@media (max-width: 720px) {
		.filters-overlay {
			width: 100%;
			height: calc(100% - max(12px, env(safe-area-inset-top)));
			margin: auto 0 0;
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
		}
	}
	:global(:root[data-keyboard-open]) .filters-overlay {
		top: var(--viewport-top);
		bottom: calc(100% - var(--viewport-top) - var(--viewport-height));
		height: var(--viewport-height);
	}
	@media (prefers-reduced-motion: no-preference) {
		.filters-overlay {
			opacity: 0;
			transform: translateY(24px);
			transition:
				opacity var(--motion-base) var(--ease-out),
				transform var(--motion-base) var(--ease-out),
				overlay var(--motion-base) allow-discrete,
				display var(--motion-base) allow-discrete;
		}
		.filters-overlay[open] {
			opacity: 1;
			transform: none;
			transition-duration: var(--spring-sheet-time);
			transition-timing-function: var(--spring-sheet), var(--spring-sheet), ease, ease;
		}
		@starting-style {
			.filters-overlay[open] {
				opacity: 0;
				transform: translateY(24px);
			}
		}
	}
	@media (prefers-reduced-motion: no-preference) and (max-width: 720px) {
		.filters-overlay {
			opacity: 1;
			transform: translateY(100%);
		}
		@starting-style {
			.filters-overlay[open] {
				opacity: 1;
				transform: translateY(100%);
			}
		}
	}
</style>
