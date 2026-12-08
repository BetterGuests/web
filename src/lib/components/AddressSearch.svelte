<script lang="ts">
	import { onDestroy } from 'svelte';
	import { TextField } from '#lib/brand/index.ts';
	import { searchAddresses, type AddressSuggestion } from '#lib/stays/reverseAddress.ts';

	let { onselect }: { onselect: (suggestion: AddressSuggestion) => void } = $props();

	const MIN_LENGTH = 4;
	const PAUSE_MS = 350;

	let query = $state('');
	let results = $state<AddressSuggestion[]>([]);
	let note = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	let pending: AbortController | undefined;

	const shown = $derived(query.trim().length >= MIN_LENGTH ? results : []);

	function stop() {
		clearTimeout(timer);
		pending?.abort();
	}

	async function search(text: string) {
		const request = new AbortController();
		pending = request;
		try {
			const found = await searchAddresses(text, request.signal);
			if (request.signal.aborted) return;
			results = found;
			note = found.length ? '' : 'No match yet. Add the street number and city.';
		} catch {
			if (!request.signal.aborted) note = 'Search is not responding. Enter the address by hand.';
		}
	}

	function schedule(event: Event & { currentTarget: HTMLInputElement }) {
		const text = event.currentTarget.value.trim();
		stop();
		note = '';
		if (text.length < MIN_LENGTH) return;
		timer = setTimeout(() => void search(text), PAUSE_MS);
	}

	function choose(suggestion: AddressSuggestion) {
		stop();
		query = '';
		results = [];
		note = '';
		onselect(suggestion);
	}

	function keys(event: KeyboardEvent) {
		if (event.key === 'Escape') results = [];
		if (event.key !== 'Enter') return;
		event.preventDefault();
		const first = shown[0];
		if (first) choose(first);
	}

	onDestroy(stop);
</script>

<div class="search">
	<TextField
		label="Search your address"
		autocomplete="off"
		bind:value={query}
		oninput={schedule}
		onkeydown={keys}
	/>
	{#if shown.length}
		<ul>
			{#each shown as suggestion (suggestion.label)}
				<li>
					<button
						type="button"
						onclick={() => {
							choose(suggestion);
						}}>{suggestion.label}</button
					>
				</li>
			{/each}
		</ul>
	{/if}
	{#if note && query}<p role="status">{note}</p>{/if}
</div>

<style>
	.search {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	ul {
		margin: 0;
		padding: 6px;
		border-radius: 18px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		list-style: none;
	}
	button {
		width: 100%;
		padding: 12px;
		border: 0;
		border-radius: 12px;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		text-align: left;
		cursor: pointer;
	}
	button:hover,
	button:focus-visible {
		background: var(--bg-sunken);
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
</style>
