<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/brand/index.ts';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import type { PmsProvider } from '#lib/content/pmsProviders.ts';
	import { detailsFills } from '#lib/stays/listingBar.ts';
	import { afterImport, type LinkedSystem } from '#lib/stays/listingSource.ts';
	import type { PmsOutcome } from '#lib/stays/pmsImport.ts';
	import { linkLabel } from '#lib/stays/pmsLinks.ts';
	import { pmsSignIns } from '#lib/stays/pmsSignIns.svelte.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		linked: readonly LinkedSystem[];
	}

	let { linked }: Props = $props();

	let importing = $state(false);
	let startWith = $state<PmsProvider | null>(null);
	let waiting = $state<readonly PmsOutcome[]>([]);

	const lead = $derived(linked[0]);
	const others = $derived(linked.slice(1));
	const heading = $derived(lead ? `Bring it in from ${lead.system.name}?` : '');
	const lede = $derived.by(() => {
		if (!lead) return '';
		if (lead.system.connection?.kept && pmsSignIns.saved.includes(lead.system.id))
			return 'We copy the details, photos and price for you.';
		return `We copy the details, photos and price. ${lead.system.name} will need your key again.`;
	});

	function bringInFrom(system: PmsProvider) {
		startWith = system;
		importing = true;
	}

	async function leave(imported: readonly PmsOutcome[]) {
		const next = afterImport(imported);
		showToast(
			next === 'listings'
				? `${imported.length} drafts saved. Photos can take a few minutes.`
				: 'Draft saved. Photos can take a few minutes.',
			{ tone: 'info', check: true }
		);
		if (next === 'listings') await goto(resolve('/hosting/listings'));
		else await goto(resolve('/hosting/listings/[listingId]/photos', next));
	}

	function received(imported: readonly PmsOutcome[], allDone: boolean) {
		if (allDone) void leave(imported);
		else waiting = imported;
	}

	$effect(() => {
		if (importing || waiting.length === 0) return;
		const imported = waiting;
		waiting = [];
		void leave(imported);
	});
</script>

{#snippet card(system: PmsProvider, note: string)}
	<button
		type="button"
		class="system"
		onclick={() => {
			bringInFrom(system);
		}}
	>
		<img src={system.art} alt="" width="48" height="48" style:background={system.fill} />
		<span class="what">
			<span class="name">{system.name}</span>
			{#if note}<span class="note">{note}</span>{/if}
		</span>
	</button>
{/snippet}

<div class="source">
	<div class="column">
		<h1 tabindex="-1">{heading}</h1>
		<p class="lede">{lede}</p>
		{#if lead}
			{@render card(lead.system, linkLabel(lead.link))}
			{#if others.length > 0}
				<h2>Also connected</h2>
				<ul class="systems">
					{#each others as { system, link } (system.id)}
						<li>{@render card(system, linkLabel(link))}</li>
					{/each}
				</ul>
			{/if}
		{/if}
	</div>
</div>

<ListingStepBar fills={detailsFills(0, 1, 0)} label={heading}>
	{#if lead}
		<Button
			variant="primary"
			size="md"
			onclick={() => {
				bringInFrom(lead.system);
			}}
		>
			Choose a place
		</Button>
	{/if}
</ListingStepBar>

<PmsImportOverlay bind:open={importing} start={startWith} onimported={received} />

<style>
	.source {
		flex: 1;
		min-height: 0;
		overflow: hidden auto;
	}
	.column {
		display: flex;
		flex-direction: column;
		gap: 16px;
		box-sizing: border-box;
		width: min(100%, calc(560px + 2 * var(--bg-page-x)));
		margin-inline: auto;
		padding: 0 var(--bg-page-x) 24px;
	}
	h1,
	h2,
	p {
		margin: 0;
	}
	h1 {
		font-family: var(--bg-sans);
		font-size: clamp(26px, 5vw, 36px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.05;
		text-wrap: balance;
	}
	h1:focus {
		outline: none;
	}
	h2 {
		margin-top: 8px;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 400;
	}
	.lede {
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.systems {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-auto-rows: 1fr;
		gap: 10px;
		height: fit-content;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.system {
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: 16px;
		border: 0;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.system:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.system img {
		flex: 0 0 auto;
		border-radius: 12px;
		object-fit: contain;
		box-shadow: var(--bg-shadow-rest);
	}
	.what {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.name {
		font-size: 15px;
		font-weight: 500;
		line-height: 1.25;
	}
	.note {
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.35;
	}
	@media (hover: hover) {
		.system:hover {
			box-shadow: inset 0 0 0 1.5px var(--bg-secondary-border-hover);
		}
	}
	@media (max-width: 400px) {
		.systems .system {
			flex-direction: column;
			align-items: flex-start;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.system {
			transition: scale var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.system:active {
			scale: 0.97;
			transition-duration: 80ms;
		}
	}
</style>
