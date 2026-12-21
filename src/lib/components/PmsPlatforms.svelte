<script lang="ts">
	import { failureOf } from '#lib/api/api.ts';
	import { disconnectPms, listPmsLinks } from '#lib/api/pms.ts';
	import { Button } from '#lib/brand/index.ts';
	import PmsAgentPrompt from '#lib/components/PmsAgentPrompt.svelte';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import { canConnect, PMS_PROVIDERS, type PmsProvider } from '#lib/content/pmsProviders.ts';
	import { linkLabel, type PmsLink } from '#lib/stays/pmsLinks.ts';
	import { loadPmsSignIns, pmsSignIns } from '#lib/stays/pmsSignIns.svelte.ts';
	import { onMount } from 'svelte';

	interface Props {
		onimported?: () => void;
	}

	let { onimported }: Props = $props();

	let open = $state(false);
	let startWith = $state<PmsProvider | null>(null);
	let links = $state<PmsLink[]>([]);
	let leaving = $state('');
	let problem = $state('');

	const linked = $derived(new Map(links.map((link) => [link.provider, link])));

	async function loadLinks() {
		try {
			links = await listPmsLinks();
		} catch {
			links = [];
		}
	}

	onMount(() => {
		void loadPmsSignIns();
		void loadLinks();
	});

	function imported() {
		void loadLinks();
		onimported?.();
	}

	async function disconnect(system: PmsProvider) {
		if (leaving) return;
		leaving = system.id;
		problem = '';
		try {
			await disconnectPms(system.id);
			links = links.filter((link) => link.provider !== system.id);
			pmsSignIns.saved = pmsSignIns.saved.filter((entry) => entry !== system.id);
		} catch (error) {
			const { status } = failureOf(error);
			problem =
				status === 0
					? 'You are offline. Try again.'
					: `We could not disconnect ${system.name}. Try again.`;
		} finally {
			leaving = '';
		}
	}

	function choose(provider: PmsProvider) {
		startWith = provider;
		open = true;
	}
</script>

<section class="platforms" aria-label="Property systems">
	<p>
		We never show your key again, and no one at Better Guests can read it. Disconnecting keeps the
		places you imported.
	</p>
	{#if problem}<p class="problem" role="alert">{problem}</p>{/if}
	<ul class="grid">
		{#each PMS_PROVIDERS as system (system.id)}
			{@const connectable = canConnect(system, pmsSignIns.ready)}
			{@const link = linked.get(system.id)}
			<li class="card">
				<img src={system.art} alt="" width="56" height="56" style:background={system.fill} />
				<h3>{system.name}</h3>
				{#if link}<p>{linkLabel(link)}</p>{:else if !connectable}<p>Not available yet.</p>{/if}
				<Button
					variant={connectable ? 'dark' : 'secondary'}
					size="sm"
					fullWidth
					aria-label="{connectable ? 'Import from' : 'Ask for'} {system.name}"
					onclick={() => {
						choose(system);
					}}
				>
					{connectable ? (link ? 'Import again' : 'Import') : 'Ask for it'}
				</Button>
				{#if link}
					<Button
						variant="ghost"
						size="sm"
						fullWidth
						loading={leaving === system.id}
						disabled={leaving !== ''}
						aria-label="Disconnect {system.name}"
						onclick={() => disconnect(system)}
					>
						Disconnect
					</Button>
				{/if}
			</li>
		{/each}
	</ul>
	<PmsAgentPrompt />
</section>

<PmsImportOverlay bind:open start={startWith} onimported={imported} />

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
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
	}
	.card img {
		border-radius: 14px;
		object-fit: contain;
		box-shadow: var(--bg-shadow-rest);
	}
	.card h3 {
		flex: 1;
	}
	.problem {
		color: var(--bg-error);
	}
</style>
