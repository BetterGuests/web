<script lang="ts">
	import { onMount } from 'svelte';
	import AuthPage from '#lib/components/AuthPage.svelte';
	import AgeGate from '#lib/components/AgeGate.svelte';
	import { readAgeGate } from '#lib/auth/age.ts';
	import type { DateParts } from '#lib/auth/types.ts';
	import { rememberPendingDob, toIsoDate } from '#lib/content/ageConfirmation.ts';

	let stage = $state<'checking' | 'gate' | 'blocked' | 'open'>('checking');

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
		onpass={(parts: DateParts) => {
			rememberPendingDob(toIsoDate(parts));
			stage = 'open';
		}}
	/>
{/if}
