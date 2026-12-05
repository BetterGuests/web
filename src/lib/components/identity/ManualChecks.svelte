<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/brand/index.ts';
	import { failureOf } from '#lib/api/api.ts';
	import { manualChecks, passManualCheck, type ManualCheck } from '#lib/identity/api.ts';

	const STATES: Record<string, string> = { NH: 'New Hampshire', RI: 'Rhode Island' };

	let requests = $state<ManualCheck[]>([]);
	let busy = $state('');
	let note = $state('');

	async function load() {
		try {
			requests = await manualChecks();
		} catch (error) {
			note = failureOf(error).message;
		}
	}

	onMount(load);

	let confirming = $state('');

	async function pass(request: ManualCheck) {
		busy = request.accountId;
		note = '';
		try {
			await passManualCheck(request.accountId);
			confirming = '';
			await load();
		} catch (error) {
			note = failureOf(error).message;
		} finally {
			busy = '';
		}
	}
</script>

{#if requests.length || note}
	<section class="manual" aria-labelledby="manual-title">
		<h2 id="manual-title">Live video checks ({requests.length})</h2>
		<p class="small">
			New Hampshire and Rhode Island guests without a passport. Email them to set up a short live
			video call. Check the license against their face and their account name. Don’t record,
			screenshot or write down anything from the license.
		</p>
		{#if note}<p role="alert">{note}</p>{/if}
		<ul>
			{#each requests as request (request.accountId)}
				<li>
					<span>
						<strong>{request.name || 'Member'}</strong>
						· {STATES[request.issuer] ?? request.issuer}
						· {request.email || 'no verified email'}
						· asked {new Date(request.requestedAt).toLocaleDateString()}
					</span>
					{#if confirming === request.accountId}
						<span class="confirm">
							Only after a live call where you saw the license next to their face, with nothing
							recorded.
							<Button
								variant="accent"
								size="sm"
								loading={busy === request.accountId}
								disabled={busy !== ''}
								onclick={() => pass(request)}>Yes, mark verified</Button
							>
							<Button variant="ghost" size="sm" onclick={() => (confirming = '')}>Cancel</Button>
						</span>
					{:else}
						<Button
							variant="secondary"
							size="sm"
							disabled={busy !== ''}
							onclick={() => (confirming = request.accountId)}>Verified on a live call</Button
						>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.manual {
		display: grid;
		gap: 8px;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: 1rem;
	}
	ul {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
		justify-content: space-between;
		padding: 12px;
		border: 1px solid var(--bg-hairline);
		border-radius: 12px;
		background: var(--bg-card);
	}
	.confirm {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
		font-size: 0.875rem;
	}
	.small {
		font-size: 0.875rem;
		color: var(--bg-sand-ink);
	}
</style>
