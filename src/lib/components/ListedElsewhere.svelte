<script lang="ts">
	import { Checkbox, Segmented, TextField } from '#lib/brand/index.ts';
	import {
		ELSEWHERE_OPTIONS,
		type ElsewhereForm,
		type ElsewhereProblems
	} from '#lib/stays/otherListings.ts';

	interface Props {
		form: ElsewhereForm;
		problems: ElsewhereProblems;
	}

	let { form = $bindable(), problems = $bindable() }: Props = $props();

	const calendarHelper = $derived(
		form.choice === 'airbnb'
			? 'On Airbnb: Calendar, Availability, Connect calendars, Export calendar. Keeps bookings from overlapping.'
			: 'Paste the calendar export link from that site. Keeps bookings from overlapping.'
	);
</script>

<section class="elsewhere" aria-labelledby="elsewhere-heading">
	<h2 id="elsewhere-heading">Do you list this place anywhere else?</h2>
	<Segmented
		label="Where else this place is listed"
		mode="radio"
		options={ELSEWHERE_OPTIONS}
		bind:value={form.choice}
		onchange={() => (problems = {})}
	/>

	{#if form.choice === 'airbnb'}
		<TextField
			label="Airbnb listing link"
			placeholder="airbnb.com/rooms/12345"
			inputmode="url"
			autocomplete="off"
			bind:value={form.airbnbUrl}
			error={problems.airbnbUrl}
			oninput={() => (problems = { ...problems, airbnbUrl: undefined })}
		/>
		<div class="pair">
			<TextField
				label="Airbnb price per night"
				inputmode="decimal"
				autocomplete="off"
				bind:value={form.airbnbNightly}
				error={problems.airbnbNightly}
				oninput={() => (problems = { ...problems, airbnbNightly: undefined })}
			/>
			<TextField
				label="Airbnb cleaning fee"
				inputmode="decimal"
				autocomplete="off"
				placeholder="0"
				bind:value={form.airbnbCleaning}
				error={problems.airbnbCleaning}
				oninput={() => (problems = { ...problems, airbnbCleaning: undefined })}
			/>
		</div>
		<Checkbox bind:checked={form.airbnbChargesGuests}>
			Airbnb adds a guest service fee on my listing
		</Checkbox>
		<p class="note">
			Guests see what the same nights cost on Airbnb next to your price here, with a link to your
			listing.
		</p>
	{/if}

	{#if form.choice !== 'no'}
		<TextField
			label={form.choice === 'airbnb' ? 'Airbnb calendar link (optional)' : 'Calendar link'}
			placeholder="https://"
			inputmode="url"
			autocomplete="off"
			helper={calendarHelper}
			bind:value={form.calendarUrl}
			error={problems.calendarUrl}
			oninput={() => (problems = { ...problems, calendarUrl: undefined })}
		/>
	{/if}
</section>

<style>
	.elsewhere {
		display: flex;
		flex-direction: column;
		gap: 14px;
		width: 100%;
		margin-top: 32px;
		padding-top: 28px;
		border-top: 1px solid var(--bg-secondary-border);
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.03em;
		text-wrap: balance;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 14px;
	}
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
</style>
