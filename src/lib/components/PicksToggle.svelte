<script lang="ts">
	import { onMount } from 'svelte';
	import { fetchPicksChoice, savePicksChoice } from '#lib/api/emailPreferences.ts';
	import { Banner, Toggle } from '#lib/brand/index.ts';

	const LOAD_FAILURE =
		'We couldn’t load this setting. Check your connection, then reload the page.';
	const SAVE_FAILURE =
		'We couldn’t save this setting. Check your connection, then switch it again.';

	let picks = $state(false);
	let loaded = $state(false);
	let failure = $state('');

	onMount(() => {
		void load();
	});

	async function load() {
		try {
			picks = await fetchPicksChoice();
			loaded = true;
		} catch {
			failure = LOAD_FAILURE;
		}
	}

	async function save(value: boolean) {
		failure = '';
		try {
			await savePicksChoice(value);
		} catch {
			picks = !value;
			failure = SAVE_FAILURE;
		}
	}
</script>

<Toggle
	label="Stays picked for you"
	sub="Weekly email based on your searches and views. Turning it off deletes that history."
	bind:checked={picks}
	disabled={!loaded}
	onchange={save}
/>
{#if failure}<Banner tone="error">{failure}</Banner>{/if}
