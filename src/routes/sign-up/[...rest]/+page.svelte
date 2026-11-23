<script>
	import { onMount } from 'svelte';
	import AuthPage from '#lib/AuthPage.svelte';
	import AgeGate from '#lib/AgeGate.svelte';
	import { readAgeGate } from '#lib/age.js';
	import { rememberPendingDob, toIsoDate } from '#lib/compliance.js';

	/** @type {'checking' | 'gate' | 'blocked' | 'open'} */
	let stage = $state('checking');

	onMount(() => {
		const saved = readAgeGate();
		stage = saved === 'adult' ? 'open' : saved === 'minor' ? 'blocked' : 'gate';
	});
</script>

<svelte:head>
	<title>Sign up · BetterGuests</title>
</svelte:head>

{#if stage === 'open'}
	<AuthPage />
{:else if stage === 'gate' || stage === 'blocked'}
	<AgeGate
		blocked={stage === 'blocked'}
		onpass={(parts) => {
			rememberPendingDob(toIsoDate(parts));
			stage = 'open';
		}}
	/>
{/if}
