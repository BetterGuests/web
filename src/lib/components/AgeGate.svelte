<script lang="ts">
	import { Button, TextField, TopBar } from '#lib/brand/index.ts';
	import {
		ageFromParts,
		digitsOnly,
		isDayEntryComplete,
		isMonthEntryComplete,
		saveAgeGate
	} from '#lib/auth/age.ts';
	import { MINIMUM_AGE } from '#lib/content/ageConfirmation.ts';

	import type { DateParts } from '#lib/auth/types.ts';

	interface Props {
		blocked?: boolean;
		onpass: (parts: DateParts) => void | Promise<void>;
	}

	let { blocked = false, onpass }: Props = $props();

	let month = $state('');
	let day = $state('');
	let year = $state('');
	let error = $state('');
	let monthRef = $state<HTMLInputElement | null>(null);
	let dayRef = $state<HTMLInputElement | null>(null);
	let yearRef = $state<HTMLInputElement | null>(null);
	let minor = $state(false);
	const underage = $derived(blocked || minor);

	type InputEvent = Event & { currentTarget: HTMLInputElement };
	type KeyEvent = KeyboardEvent & { currentTarget: HTMLInputElement };

	function cleaned(event: InputEvent): string {
		const value = digitsOnly(event.currentTarget.value);
		event.currentTarget.value = value;
		return value;
	}

	function onMonthInput(event: InputEvent) {
		month = cleaned(event);
		if (isMonthEntryComplete(month)) dayRef?.focus();
	}

	function onDayInput(event: InputEvent) {
		day = cleaned(event);
		if (isDayEntryComplete(day)) yearRef?.focus();
	}

	function onYearInput(event: InputEvent) {
		year = cleaned(event);
	}

	function stepBackOnEmptyBackspace(event: KeyEvent, previous: HTMLInputElement | null) {
		if (event.key === 'Backspace' && event.currentTarget.value === '') previous?.focus();
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const result = ageFromParts({ month, day, year });
		if (!result.ok) {
			error = 'Enter a real date of birth.';
			return;
		}
		if (result.age < MINIMUM_AGE) {
			saveAgeGate('minor');
			minor = true;
			return;
		}
		saveAgeGate('adult');
		void onpass({ month, day, year });
	}
</script>

<div class="screen">
	<TopBar backHref="/" />
	<main class="content">
		{#if underage}
			<h1 class="serif">You must be <em>{MINIMUM_AGE} or older.</em></h1>
			<p class="lede">
				Better Guests is for adults. We cannot create an account for you, and we have not saved your
				date of birth.
			</p>
		{:else}
			<h1 class="serif">When is your <em>birthday?</em></h1>
			<p class="lede">
				You must be {MINIMUM_AGE} or older to book or host. We use this only to check your age.
			</p>
			<form id="age-form" onsubmit={submit} novalidate>
				<div class="row">
					<TextField
						label="Month"
						name="month"
						inputmode="numeric"
						maxlength={2}
						autocomplete="bday-month"
						clearable={false}
						bind:value={month}
						bind:ref={monthRef}
						oninput={onMonthInput}
					/>
					<TextField
						label="Day"
						name="day"
						inputmode="numeric"
						maxlength={2}
						autocomplete="bday-day"
						clearable={false}
						bind:value={day}
						bind:ref={dayRef}
						oninput={onDayInput}
						onkeydown={(event: KeyEvent) => {
							stepBackOnEmptyBackspace(event, monthRef);
						}}
					/>
					<TextField
						label="Year"
						name="year"
						inputmode="numeric"
						maxlength={4}
						autocomplete="bday-year"
						clearable={false}
						bind:value={year}
						bind:ref={yearRef}
						oninput={onYearInput}
						onkeydown={(event: KeyEvent) => {
							stepBackOnEmptyBackspace(event, dayRef);
						}}
					/>
				</div>
				{#if error}
					<p class="error" role="alert">{error}</p>
				{/if}
			</form>
		{/if}
	</main>
	{#if !underage}
		<div class="dock">
			<Button type="submit" form="age-form" fullWidth>Continue</Button>
		</div>
	{/if}
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.screen {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px 0;
	}
	.content {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: 14px;
		padding-bottom: 12px;
	}
	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		letter-spacing: -0.06em;
	}
	h1 {
		margin: 4px 0;
		font-size: 36px;
		line-height: 1;
	}
	h1 em {
		font-style: italic;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr 1fr 1.4fr;
		gap: 10px;
	}
	.error {
		margin: 10px 0 0;
		color: var(--bg-rust, #b4411a);
		font-size: 14px;
	}
	.dock {
		position: sticky;
		bottom: 0;
		margin: 0 -20px;
		padding: 16px 20px max(24px, env(safe-area-inset-bottom));
		background: linear-gradient(to top, var(--bg-ground) 70%, transparent);
	}
</style>
