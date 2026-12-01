<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import CalendarSync from '#lib/components/CalendarSync.svelte';
	import FormSkeleton from '#lib/components/FormSkeleton.svelte';
	import HostBlockDates from '#lib/components/HostBlockDates.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import { reloadCover } from '#lib/stays/hostCovers.svelte.ts';
	import {
		LISTING_TOOL_TITLES,
		toolFromPath,
		type OpenListingTool
	} from '#lib/stays/listingTools.ts';
	import { openFromClick, setToolSheet } from '#lib/ui/toolSheet.ts';

	interface Props {
		onblocks?: (listingId: string, blocks: BlockedDates[]) => void;
		onclosed?: () => void;
	}

	let { onblocks, onclosed }: Props = $props();

	const EDITORS = {
		photos: () => import('../../routes/hosting/listings/[listingId]/photos/+page.svelte'),
		price: () => import('../../routes/hosting/listings/[listingId]/price/+page.svelte'),
		arrival: () => import('../../routes/hosting/listings/[listingId]/arrival/+page.svelte'),
		welcome: () => import('../../routes/hosting/listings/[listingId]/welcome/+page.svelte'),
		messages: () => import('../../routes/hosting/listings/[listingId]/messages/+page.svelte')
	};

	const active = $derived(page.state.listingTool);

	let open = $state(false);
	let shown = $state.raw<OpenListingTool | null>(null);
	let opening = $state(0);
	let titleBefore = '';

	$effect.pre(() => {
		const next = active;
		untrack(() => {
			if (next) {
				if (!open) titleBefore = document.title;
				shown = next;
				opening += 1;
			}
			open = Boolean(next);
		});
	});

	function close() {
		window.history.back();
	}

	function closed() {
		if (page.state.listingTool) close();
		document.title = titleBefore;
		if (shown?.tool === 'photos') void reloadCover(shown.listingId);
		onclosed?.();
	}

	function followEditorLink(event: MouseEvent) {
		const link = event.target instanceof Element ? event.target.closest('a') : null;
		const next = link ? toolFromPath(link.pathname) : null;
		if (next) openFromClick(event, next);
	}

	setToolSheet({
		get listingId() {
			return shown?.listingId ?? '';
		},
		close
	});
</script>

<Modal bind:open sheet title={shown ? LISTING_TOOL_TITLES[shown.tool] : ''} onclose={closed}>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="tool" onclick={followEditorLink}>
		{#key opening}
			{#if shown?.tool === 'block'}
				<HostBlockDates
					listingId={shown.listingId}
					onblocks={(blocks: BlockedDates[]) => onblocks?.(shown?.listingId ?? '', blocks)}
				/>
			{:else if shown?.tool === 'sync'}
				<CalendarSync
					listingId={shown.listingId}
					onblocks={(blocks: BlockedDates[]) => onblocks?.(shown?.listingId ?? '', blocks)}
				/>
			{:else if shown}
				{#await EDITORS[shown.tool]()}
					<FormSkeleton />
				{:then editor}
					<editor.default />
				{:catch}
					<p role="alert">That did not load. Close this and try again.</p>
				{/await}
			{/if}
		{/key}
	</div>
</Modal>

<style>
	.tool {
		--sheet-gutter: 28px;
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 100%;
	}
	@media (max-width: 720px) {
		.tool {
			--sheet-gutter: 16px;
		}
	}
	.tool :global(.screen) {
		gap: 20px;
		min-height: 0;
		padding: 0;
	}
	.tool :global(h1),
	.tool :global(.blocker h2),
	.tool :global(.sync h2) {
		display: none;
	}
</style>
