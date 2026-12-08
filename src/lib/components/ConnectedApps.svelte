<script lang="ts">
	import { onMount } from 'svelte';
	import { failureOf } from '#lib/api/api.ts';
	import { disconnectApp, listConnectedApps } from '#lib/api/oauthConnections.ts';
	import { lastUsedLabel, type ConnectedApp } from '#lib/api/oauthConnectionsParsing.ts';

	let apps = $state<ConnectedApp[]>([]);
	let loaded = $state(false);
	let failure = $state('');
	let busy = $state('');

	onMount(async () => {
		try {
			apps = await listConnectedApps();
		} catch (error) {
			failure = failureOf(error).message;
		} finally {
			loaded = true;
		}
	});

	async function disconnect(app: ConnectedApp) {
		busy = app.clientId;
		failure = '';
		try {
			await disconnectApp(app.clientId);
			apps = apps.filter((other) => other.clientId !== app.clientId);
		} catch (error) {
			failure = failureOf(error).message;
		} finally {
			busy = '';
		}
	}
</script>

<section class="apps" aria-label="Connected apps">
	<p class="intro">
		Apps like ChatGPT and Claude you've allowed to search stays and send booking requests for you.
		Disconnecting stops them right away.
	</p>
	{#if failure}<p class="problem" role="alert">{failure}</p>{/if}
	{#if loaded && apps.length === 0 && !failure}
		<p class="empty">No apps are connected.</p>
	{/if}
	<ul>
		{#each apps as app (app.clientId)}
			<li>
				<div>
					<strong>{app.name}</strong>
					<span>{lastUsedLabel(app)}</span>
				</div>
				<button type="button" disabled={busy === app.clientId} onclick={() => disconnect(app)}>
					Disconnect
				</button>
			</li>
		{/each}
	</ul>
</section>

<style>
	.apps {
		display: grid;
		gap: 0.75rem;
	}
	.intro,
	.empty {
		margin: 0;
		opacity: 0.75;
		font-size: 0.9rem;
	}
	.problem {
		margin: 0;
		color: #b3261e;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.9rem 1rem;
		background: var(--bg-card);
		border: 1px solid var(--bg-hairline);
		border-radius: 0.9rem;
	}
	li div {
		display: grid;
	}
	li span {
		font-size: 0.85rem;
		opacity: 0.7;
	}
	button {
		font: inherit;
		font-weight: 600;
		padding: 0.5rem 0.9rem;
		border-radius: 0.65rem;
		border: 1px solid var(--bg-secondary-border);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
</style>
