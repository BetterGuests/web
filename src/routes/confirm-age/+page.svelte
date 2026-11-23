<script lang="ts">
	import type { DateParts } from '#lib/auth/types.ts';
	import { page } from '$app/state';
	import AgeGate from '#lib/components/AgeGate.svelte';
	import { safeNextPath } from '#lib/auth/paths.ts';
	import { confirmAge, isUnderage, toIsoDate } from '#lib/content/ageConfirmation.ts';

	let blocked = $state(false);
	let failure = $state('');

	const next = $derived(safeNextPath(page.url.searchParams.get('next')) ?? '/');

	async function submit(parts: DateParts) {
		failure = '';
		try {
			await confirmAge(toIsoDate(parts));
			window.location.assign(next);
		} catch (error) {
			if (isUnderage(error)) blocked = true;
			else failure = error instanceof Error ? error.message : 'Something went wrong.';
		}
	}
</script>

<svelte:head>
	<title>Confirm your age · BetterGuests</title>
</svelte:head>

<AgeGate {blocked} onpass={submit} />
{#if failure}
	<p class="failure" role="alert">{failure}</p>
{/if}

<style>
	.failure {
		margin: 0;
		padding: 12px 20px;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-align: center;
	}
</style>
