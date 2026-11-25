<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { createListing } from '#lib/api/listings.ts';
	import { Button, Segmented, TextField, TopBar } from '#lib/brand/index.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import StepStage from '#lib/components/StepStage.svelte';
	import { rememberHostListing } from '#lib/stays/hostListings.ts';
	import {
		LISTING_STEPS,
		LISTING_TYPES,
		PROPERTY_TYPES,
		firstStepWithErrors,
		restoreListingForm,
		stepErrors,
		validateListingForm,
		type ListingFormErrors
	} from '#lib/stays/listingForm.ts';

	const FORM_STORAGE_PREFIX = 'bg:new-listing-form';
	const NEW_LISTING_PATH = '/hosting/new';
	const COORDINATE_DECIMALS = 6;

	const ctx = useClerkContext();
	const formStorageKey = `${FORM_STORAGE_PREFIX}:${ctx.auth.userId ?? ''}`;

	let form = $state(restoreListingForm(readSavedForm()));
	let errors = $state<ListingFormErrors>({});
	let message = $state('');
	let saving = $state(false);
	let locating = $state(false);
	let formElement = $state<HTMLFormElement>();
	let heading = $state<HTMLHeadingElement>();
	let stepIndex = $state(0);

	const stepIds = LISTING_STEPS.map((step) => step.id);
	const current = $derived(LISTING_STEPS[stepIndex] ?? LISTING_STEPS[0]);
	const isLastStep = $derived(stepIndex === LISTING_STEPS.length - 1);

	function readSavedForm(): string | null {
		try {
			return sessionStorage.getItem(formStorageKey);
		} catch {
			return null;
		}
	}

	$effect(() => {
		const snapshot = JSON.stringify(form);
		try {
			sessionStorage.setItem(formStorageKey, snapshot);
		} catch {
			return;
		}
	});

	function forgetForm() {
		try {
			sessionStorage.removeItem(formStorageKey);
		} catch {
			return;
		}
	}

	function useCurrentLocation() {
		locating = true;
		message = '';
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				form.latitude = coords.latitude.toFixed(COORDINATE_DECIMALS);
				form.longitude = coords.longitude.toFixed(COORDINATE_DECIMALS);
				locating = false;
			},
			() => {
				message = 'We could not read your location. Type the latitude and longitude instead.';
				locating = false;
			}
		);
	}

	async function focusFirstError() {
		await tick();
		formElement?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
	}

	async function showStep(index: number) {
		stepIndex = index;
		message = '';
		await tick();
		heading?.focus({ preventScroll: true });
	}

	async function refuse(found: ListingFormErrors) {
		errors = found;
		message = 'Check the highlighted fields.';
		await focusFirstError();
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		message = '';
		const found = stepErrors(form, current);
		if (Object.keys(found).length > 0) return refuse(found);
		errors = {};
		if (!isLastStep) return showStep(stepIndex + 1);
		const result = validateListingForm(form);
		if (!result.ok) {
			await showStep(firstStepWithErrors(result.errors));
			return refuse(result.errors);
		}
		const userId = ctx.auth.userId;
		if (!userId) return;
		saving = true;
		try {
			const listingId = await createListing(result.body);
			rememberHostListing(userId, {
				id: listingId,
				title: result.body.title,
				city: result.body.address.city,
				published: false
			});
			await goto(resolve('/hosting/listings/[listingId]/photos', { listingId }));
			forgetForm();
		} catch (error) {
			const agePath = ageConfirmationPath(error, NEW_LISTING_PATH);
			if (agePath) {
				await goto(resolve(agePath));
				return;
			}
			message = failureOf(error).message || 'That did not go through. Try again.';
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>List your place · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<TopBar backHref="/account#listings">
		<div
			class="progress"
			role="progressbar"
			aria-label="Listing progress"
			aria-valuemin={1}
			aria-valuemax={LISTING_STEPS.length}
			aria-valuenow={stepIndex + 1}
			aria-valuetext={`Step ${stepIndex + 1} of ${LISTING_STEPS.length}: ${current.heading}`}
		>
			{#each LISTING_STEPS as step, index (step.id)}
				<span class="segment" class:done={index <= stepIndex}></span>
			{/each}
		</div>
	</TopBar>
	<main class="content">
		<header class="intro">
			<h1 bind:this={heading} tabindex="-1">{current.heading}</h1>
			<p class="lede">{current.lede}</p>
		</header>

		<form bind:this={formElement} onsubmit={submit} novalidate>
			<div class="fields">
				<StepStage step={current.id} order={stepIds}>
					{#snippet children(id)}
						<div class="group">
							{#if id === 'place'}
								<Segmented
									mode="radio"
									label="What guests get"
									options={LISTING_TYPES.map((option) => ({ ...option }))}
									bind:value={form.type}
								/>
								<label class="field">
									<span>Property type</span>
									<select bind:value={form.propertyType}>
										{#each PROPERTY_TYPES as option (option.value)}
											<option value={option.value}>{option.label}</option>
										{/each}
									</select>
								</label>
							{:else if id === 'address'}
								<TextField
									label="Street address"
									autocomplete="address-line1"
									required
									error={errors.line1}
									bind:value={form.line1}
								/>
								<TextField
									label="Unit (optional)"
									autocomplete="address-line2"
									error={errors.line2}
									bind:value={form.line2}
								/>
								<div class="pair">
									<TextField
										label="City"
										autocomplete="address-level2"
										required
										error={errors.city}
										bind:value={form.city}
									/>
									<TextField
										label="State or region"
										autocomplete="address-level1"
										error={errors.region}
										bind:value={form.region}
									/>
								</div>
								<div class="pair">
									<TextField
										label="Postal code"
										autocomplete="postal-code"
										error={errors.postalCode}
										bind:value={form.postalCode}
									/>
									<TextField
										label="Country code"
										autocomplete="country"
										maxlength={2}
										required
										error={errors.countryCode}
										bind:value={form.countryCode}
									/>
								</div>
							{:else if id === 'pin'}
								<Button
									variant="secondary"
									size="md"
									loading={locating}
									onclick={useCurrentLocation}
								>
									I am there now, use my location
								</Button>
								<div class="pair">
									<TextField
										label="Latitude"
										inputmode="text"
										required
										error={errors.latitude}
										bind:value={form.latitude}
									/>
									<TextField
										label="Longitude"
										inputmode="text"
										required
										error={errors.longitude}
										bind:value={form.longitude}
									/>
								</div>
							{:else if id === 'space'}
								<div class="pair">
									<TextField
										label="Guests"
										inputmode="numeric"
										clearable={false}
										error={errors.maxGuests}
										bind:value={form.maxGuests}
									/>
									<TextField
										label="Bedrooms"
										inputmode="numeric"
										clearable={false}
										error={errors.bedrooms}
										bind:value={form.bedrooms}
									/>
								</div>
								<div class="pair">
									<TextField
										label="Beds"
										inputmode="numeric"
										clearable={false}
										error={errors.beds}
										bind:value={form.beds}
									/>
									<TextField
										label="Bathrooms"
										inputmode="decimal"
										clearable={false}
										error={errors.bathrooms}
										bind:value={form.bathrooms}
									/>
								</div>
								<TextField
									label="Minimum age to book"
									inputmode="numeric"
									clearable={false}
									error={errors.minimumAge}
									bind:value={form.minimumAge}
								/>
							{:else}
								<TextField label="Title" required error={errors.title} bind:value={form.title} />
								<label class="field">
									<span>Description (at least 20 characters)</span>
									<textarea
										rows="5"
										required
										aria-invalid={errors.description ? 'true' : undefined}
										aria-describedby={errors.description ? 'description-error' : undefined}
										bind:value={form.description}></textarea>
								</label>
								{#if errors.description}
									<p id="description-error" class="error" role="alert">{errors.description}</p>
								{/if}
							{/if}
						</div>
					{/snippet}
				</StepStage>
			</div>

			<footer class="actions" class:first={stepIndex === 0}>
				{#if message}<p class="error" role="alert">{message}</p>{/if}
				{#if stepIndex > 0}
					<Button variant="secondary" disabled={saving} onclick={() => showStep(stepIndex - 1)}>
						Back
					</Button>
				{/if}
				<Button type="submit" fullWidth loading={saving}>
					{isLastStep ? 'Save draft' : 'Continue'}
				</Button>
			</footer>
		</form>
	</main>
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
		width: 100%;
		height: 100dvh;
		padding: 8px var(--bg-page-x) max(16px, env(safe-area-inset-bottom));
		overflow: hidden;
	}
	.progress {
		display: flex;
		gap: 6px;
		align-items: center;
		width: min(100%, 480px);
		height: 44px;
		margin: 0 auto;
	}
	.segment {
		flex: 1;
		height: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-hairline);
	}
	.segment.done {
		background: var(--bg-accent);
	}
	.content,
	form {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}
	.content {
		gap: 20px;
		width: min(100%, 480px);
		margin: 0 auto;
	}
	.intro {
		text-align: center;
	}
	h1 {
		margin: 0 0 8px;
		font-family: var(--bg-sans);
		font-size: clamp(26px, 5vw, 36px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.05;
		text-wrap: balance;
	}
	h1:focus {
		outline: none;
	}
	.fields {
		flex: 1;
		min-height: 0;
		overflow: hidden auto;
	}
	.group {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
		padding: 4px;
	}
	.group :global(.bg-segmented button) {
		min-width: 0;
		padding: 0 6px;
		font-size: 14px;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		gap: 10px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	select,
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 14px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}
	textarea {
		resize: none;
	}
	select:focus-visible,
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	textarea[aria-invalid='true'] {
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
	}
	.actions {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 10px;
		padding-top: 12px;
	}
	.actions.first {
		grid-template-columns: minmax(0, 1fr);
	}
	.actions .error {
		grid-column: 1 / -1;
		text-align: center;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
