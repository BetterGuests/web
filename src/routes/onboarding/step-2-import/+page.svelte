<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { isPmsConnected } from '#lib/api/hostBilling.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import OnboardingShell from '#lib/components/OnboardingShell.svelte';
	import PmsAgentPrompt from '#lib/components/PmsAgentPrompt.svelte';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import { takePmsPass } from '#lib/stays/pmsHandoff.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const UNAUTHORIZED = 401;
	const JOIN_PATH = '/onboarding/step-1-join';
	const NEXT_PATH = '/onboarding/step-3-subscribe';

	const signedIn = takePmsPass();

	let importing = $state(signedIn !== null);
	let loading = $state(true);
	let failed = $state(false);
	let connected = $state(false);

	async function load() {
		loading = true;
		failed = false;
		try {
			connected = await isPmsConnected();
		} catch (error) {
			if (failureOf(error).status === UNAUTHORIZED) {
				await goto(resolve(JOIN_PATH as '/'), { replace: true });
				return;
			}
			failed = true;
		} finally {
			loading = false;
		}
	}

	async function refreshConnected() {
		try {
			connected = await isPmsConnected();
		} catch (error) {
			showToast(failureOf(error).message || 'We could not check your property system.');
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Import your places · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<OnboardingShell current="import">
	{#if loading}
		<Skeleton height="220px" radius="var(--bg-radius-card)" />
	{:else if failed}
		<RetryCard message="We could not load this step." busy={false} onretry={load} />
	{:else}
		<h1>Connect your property system</h1>
		<p class="intro">Import your places, or skip this and add them yourself.</p>
		<PmsPrompt framed headed={false} onimported={refreshConnected} />
		<PmsAgentPrompt />
		<div class="actions">
			<Button variant={connected ? 'primary' : 'secondary'} href={resolve(NEXT_PATH as '/')}>
				{connected ? 'Continue' : 'Skip for now'}
			</Button>
		</div>
	{/if}
</OnboardingShell>

{#if signedIn}
	<PmsImportOverlay
		bind:open={importing}
		start={signedIn.provider}
		pass={signedIn.pass}
		onimported={refreshConnected}
	/>
{/if}

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	h1 {
		margin: 0;
		font-size: clamp(32px, 6vw, 48px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.04em;
	}
	.intro {
		margin: -8px 0 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.45;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
	}
</style>
