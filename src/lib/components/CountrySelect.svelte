<script lang="ts">
	import { COUNTRIES, DEFAULT_COUNTRY, countryFlag, findCountry } from '#lib/auth/countries.ts';

	interface Props {
		value?: string;
		disabled?: boolean;
	}

	let { value = $bindable<string>(DEFAULT_COUNTRY), disabled = false }: Props = $props();

	const current = $derived(findCountry(value));
</script>

<label class="picker" class:disabled>
	<span class="shown" aria-hidden="true">
		<span class="flag">{countryFlag(current.code)}</span>
		<span class="dial">+{current.dial}</span>
		<svg
			width="14"
			height="14"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			class="chevron"><path d="M6 9l6 6 6-6" /></svg
		>
	</span>
	<select aria-label="Country code" bind:value {disabled}>
		{#each COUNTRIES as country (country.code)}
			<option value={country.code}>{country.name} (+{country.dial})</option>
		{/each}
	</select>
</label>

<style>
	.picker {
		position: relative;
		display: block;
		flex: 0 0 auto;
		box-sizing: border-box;
		width: 108px;
		height: 62px;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		cursor: pointer;
	}
	.picker:focus-within {
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1.5px var(--bg-focus);
	}
	.picker.disabled {
		cursor: not-allowed;
		opacity: 0.6;
	}
	.shown {
		display: flex;
		gap: 6px;
		align-items: center;
		justify-content: center;
		height: 100%;
		font-size: 16px;
		pointer-events: none;
	}
	.flag {
		font-size: 20px;
		line-height: 1;
	}
	.chevron {
		color: var(--bg-ink-3);
	}
	select {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
		font-size: 16px;
	}
</style>
