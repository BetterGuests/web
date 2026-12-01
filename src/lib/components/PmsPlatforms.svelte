<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import { canConnect, PMS_PROVIDERS, type PmsProvider } from '#lib/content/pmsProviders.ts';
	import { loadPmsSignIns, pmsSignIns } from '#lib/stays/pmsSignIns.svelte.ts';
	import { onMount } from 'svelte';

	interface Props {
		onimported?: () => void;
	}

	let { onimported }: Props = $props();

	let open = $state(false);
	let startWith = $state<PmsProvider | null>(null);

	onMount(() => {
		void loadPmsSignIns();
	});

	function choose(provider: PmsProvider) {
		startWith = provider;
		open = true;
	}
</script>

<section class="platforms" aria-label="Property systems">
	<p>Bring your places across as private drafts. We do not save your key.</p>
	<ul class="grid">
		{#each PMS_PROVIDERS as system (system.id)}
			{@const connectable = canConnect(system, pmsSignIns.ready)}
			<li class="card">
				<img src={system.art} alt="" width="56" height="56" style:background={system.fill} />
				<h3>{system.name}</h3>
				<p>{connectable ? 'Import places, photos and details.' : 'Not available yet.'}</p>
				<Button
					variant={connectable ? 'dark' : 'secondary'}
					size="sm"
					fullWidth
					aria-label="{connectable ? 'Import from' : 'Ask for'} {system.name}"
					onclick={() => {
						choose(system);
					}}
				>
					{connectable ? 'Import' : 'Ask for it'}
				</Button>
			</li>
		{/each}
	</ul>
</section>

<PmsImportOverlay bind:open start={startWith} {onimported} />

<style>
	.platforms {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	h3,
	p {
		margin: 0;
	}
	h3 {
		font-size: 17px;
		font-weight: 600;
		line-height: 1.25;
	}
	p {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr));
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.card {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		box-sizing: border-box;
		padding: 16px;
		border-radius: var(--bg-radius-compact-card);
		background: var(--bg-sunken);
	}
	.card img {
		border-radius: 14px;
		object-fit: contain;
		box-shadow: var(--bg-shadow-rest);
	}
	.card p {
		flex: 1;
	}
</style>
