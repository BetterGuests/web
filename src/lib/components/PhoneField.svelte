<script lang="ts">
	import { TextField } from '#lib/brand/index.ts';
	import CountrySelect from '#lib/components/CountrySelect.svelte';
	import { DEFAULT_COUNTRY } from '#lib/auth/countries.ts';

	interface Props {
		country?: string;
		value?: string;
		ref?: HTMLInputElement | null;
		disabled?: boolean;
		error?: string;
		[key: string]: unknown;
	}

	let {
		country = $bindable(DEFAULT_COUNTRY),
		value = $bindable(''),
		ref = $bindable(null),
		disabled = false,
		error = '',
		...rest
	}: Props = $props();
</script>

<div class="phone">
	<CountrySelect bind:value={country} {disabled} />
	<div class="field">
		<TextField
			{...rest}
			label="Phone number"
			type="tel"
			inputmode="tel"
			autocomplete="tel-national"
			name="phone"
			{error}
			{disabled}
			bind:ref
			bind:value
		/>
	</div>
</div>

<style>
	.phone {
		display: flex;
		gap: 8px;
		align-items: flex-start;
	}
	.field {
		flex: 1 1 auto;
		min-width: 0;
	}
</style>
