<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { createListing } from '#lib/api/listings.ts';
	import { Button, Segmented, TextField, TopBar } from '#lib/brand/index.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { rememberHostListing } from '#lib/stays/hostListings.ts';
	import {
		LISTING_TYPES,
		PROPERTY_TYPES,
		restoreListingForm,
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

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const userId = ctx.auth.userId;
		if (saving || !userId) return;
		message = '';
		const result = validateListingForm(form);
		errors = result.ok ? {} : result.errors;
		if (!result.ok) {
			message = 'Check the highlighted fields.';
			await focusFirstError();
			return;
		}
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
	<TopBar backHref="/account#listings" title="List your place" />
	<main class="content">
		<h1 class="serif">Tell us about <em>your place.</em></h1>
		<p class="lede">
			This saves a private draft. Next you add photos and a price, send proof that the place is
			yours, then publish.
		</p>

		<form bind:this={formElement} onsubmit={submit} novalidate>
			<fieldset>
				<legend>Type of place</legend>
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
			</fieldset>

			<fieldset>
				<legend>Location</legend>
				<p class="lede">Guests see the city and an approximate spot on the map.</p>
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
				<TextField
					label="City"
					autocomplete="address-level2"
					required
					error={errors.city}
					bind:value={form.city}
				/>
				<div class="pair">
					<TextField
						label="State or region"
						autocomplete="address-level1"
						error={errors.region}
						bind:value={form.region}
					/>
					<TextField
						label="Postal code"
						autocomplete="postal-code"
						error={errors.postalCode}
						bind:value={form.postalCode}
					/>
				</div>
				<TextField
					label="Country code"
					autocomplete="country"
					maxlength={2}
					required
					error={errors.countryCode}
					bind:value={form.countryCode}
				/>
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
				<Button variant="secondary" size="md" loading={locating} onclick={useCurrentLocation}>
					I am there now, use my location
				</Button>
			</fieldset>

			<fieldset>
				<legend>Space</legend>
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
			</fieldset>

			<fieldset>
				<legend>Title and description</legend>
				<TextField label="Title" required error={errors.title} bind:value={form.title} />
				<label class="field">
					<span>Description (at least 20 characters)</span>
					<textarea
						rows="6"
						required
						aria-invalid={errors.description ? 'true' : undefined}
						aria-describedby={errors.description ? 'description-error' : undefined}
						bind:value={form.description}></textarea>
				</label>
				{#if errors.description}
					<p id="description-error" class="error" role="alert">{errors.description}</p>
				{/if}
			</fieldset>

			{#if message}<p class="error" role="alert">{message}</p>{/if}
			<Button type="submit" fullWidth loading={saving}>Save and continue</Button>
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
		box-sizing: border-box;
		width: 100%;
		padding: 8px var(--bg-page-x) 48px;
		overflow-x: clip;
	}
	.content,
	form,
	fieldset {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}
	.content {
		max-width: 520px;
	}
	form {
		gap: 32px;
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 14px;
		padding: 0;
		font-size: 19px;
		font-weight: 500;
		letter-spacing: -0.01em;
	}
	.serif {
		margin: 4px 0 4px;
		font-family: var(--bg-serif);
		font-size: 36px;
		font-weight: 400;
		line-height: 1;
		letter-spacing: -0.03em;
	}
	em {
		color: var(--bg-accent);
		font-style: italic;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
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
		resize: vertical;
	}
	select:focus-visible,
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	textarea[aria-invalid='true'] {
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
	@media (max-width: 720px) {
		.screen {
			padding-bottom: calc(112px + env(safe-area-inset-bottom));
		}
	}
</style>
