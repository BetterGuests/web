<script lang="ts">
	import { TextField } from '#lib/brand/index.ts';
	import { JOB_TITLES, US_STATES, type Owner } from '#lib/payouts/application.ts';

	interface Props {
		owner: Owner;
		ssnOnFile?: string;
		withRole?: boolean;
		disabled?: boolean;
	}

	let { owner = $bindable(), ssnOnFile, withRole = false, disabled = false }: Props = $props();
	const id = $props.id();
</script>

<div class="grid">
	<TextField
		label="First name"
		bind:value={owner.firstName}
		autocomplete="off"
		maxlength={25}
		{disabled}
	/>
	<TextField
		label="Last name"
		bind:value={owner.lastName}
		autocomplete="off"
		maxlength={25}
		{disabled}
	/>
	<TextField label="Email" type="email" bind:value={owner.email} autocomplete="off" {disabled} />
	<TextField
		label="Mobile phone"
		type="tel"
		inputmode="tel"
		bind:value={owner.phone}
		autocomplete="off"
		{disabled}
	/>
	<TextField
		label="Date of birth"
		type="date"
		bind:value={owner.birthDate}
		clearable={false}
		{disabled}
	/>
	<TextField
		label="Social Security number"
		type="password"
		inputmode="numeric"
		autocomplete="off"
		maxlength={11}
		bind:value={owner.ssn}
		helper={ssnOnFile ? `On file, ending ${ssnOnFile}. Leave blank to keep it.` : undefined}
		{disabled}
	/>
	{#if withRole}
		<label class="select">
			<span>Role</span>
			<select bind:value={owner.jobTitle} {disabled} id="{id}-role">
				<option value="" disabled>Choose</option>
				{#each JOB_TITLES as title (title)}
					<option value={title}>{title}</option>
				{/each}
			</select>
		</label>
		<TextField
			label="Ownership %"
			inputmode="numeric"
			maxlength={3}
			bind:value={owner.ownership}
			{disabled}
		/>
	{/if}
</div>

<fieldset>
	<legend>Home address</legend>
	<div class="grid">
		<div class="wide">
			<TextField
				label="Street address"
				bind:value={owner.home.address}
				autocomplete="off"
				{disabled}
			/>
		</div>
		<TextField label="City" bind:value={owner.home.city} autocomplete="off" {disabled} />
		<label class="select">
			<span>State</span>
			<select bind:value={owner.home.state} {disabled}>
				<option value="" disabled>Choose</option>
				{#each US_STATES as code (code)}
					<option value={code}>{code}</option>
				{/each}
			</select>
		</label>
		<TextField
			label="ZIP code"
			inputmode="numeric"
			maxlength={5}
			bind:value={owner.home.zip}
			autocomplete="off"
			{disabled}
		/>
	</div>
</fieldset>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 12px;
	}
	.wide {
		grid-column: 1 / -1;
	}
	fieldset {
		margin: 4px 0 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 8px;
		color: var(--bg-ink-2);
		font-size: 14px;
		font-weight: 600;
	}
	.select {
		display: flex;
		flex-direction: column;
		gap: 4px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	select {
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: 0 12px;
		border: 0;
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}
</style>
