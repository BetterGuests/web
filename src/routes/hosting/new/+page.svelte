<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { getHostBilling } from '#lib/api/hostBilling.ts';
	import { createListing } from '#lib/api/listings.ts';
	import { listPmsLinks } from '#lib/api/pms.ts';
	import { idCheckPath, needsIdCheck } from '#lib/auth/hostGate.ts';
	import { getVerificationStatus } from '#lib/api/verificationStatus.ts';
	import { BrandLoader, Button, TextField } from '#lib/brand/index.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import AddressMap from '#lib/components/AddressMap.svelte';
	import AiListingHelper from '#lib/components/AiListingHelper.svelte';
	import type { AiListingFields } from '#lib/stays/aiListing.ts';
	import AddressSearch from '#lib/components/AddressSearch.svelte';
	import ChoiceTiles from '#lib/components/ChoiceTiles.svelte';
	import CountStepper from '#lib/components/CountStepper.svelte';
	import HostIcon from '#lib/components/HostIcon.svelte';
	import ListingSource from '#lib/components/ListingSource.svelte';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import StepStage from '#lib/components/StepStage.svelte';
	import { rememberHostListing } from '#lib/stays/hostListings.ts';
	import { detailsFills, filledShare } from '#lib/stays/listingBar.ts';
	import {
		lookUpAddress,
		searchAddresses,
		type AddressSuggestion
	} from '#lib/stays/reverseAddress.ts';
	import {
		LISTING_STEPS,
		LISTING_TYPES,
		PIN_MISSING,
		PROPERTY_TYPES,
		firstStepWithErrors,
		restoreListingForm,
		stepErrors,
		validateListingForm,
		type ListingFormErrors
	} from '#lib/stays/listingForm.ts';
	import { isStarted, linkedSystems, type LinkedSystem } from '#lib/stays/listingSource.ts';
	import { newListingFormKey } from '#lib/stays/newListingForm.ts';
	import { loadPmsSignIns } from '#lib/stays/pmsSignIns.svelte.ts';

	const NEW_LISTING_PATH = '/hosting/new';
	const CONNECT_PATH = '/onboarding/step-2-import';
	const CARD_PATH = '/onboarding/step-4-card?then=listing';
	const COORDINATE_DECIMALS = 6;

	type IdGate = 'checking' | 'passed' | 'error';

	const ctx = useClerkContext();
	let idGate = $state<IdGate>('checking');
	let idFailure = $state<unknown>(null);
	let left = false;
	let linked = $state.raw<LinkedSystem[]>([]);
	let askingSource = $state(false);

	async function checkId() {
		idGate = 'checking';
		try {
			const [status, links, billing] = await Promise.all([
				getVerificationStatus(),
				listPmsLinks(),
				getHostBilling(),
				loadPmsSignIns()
			]);
			if (left) return;
			if (needsIdCheck(status)) {
				await goto(resolve(idCheckPath(NEW_LISTING_PATH)), { replace: true });
				return;
			}
			linked = linkedSystems(links);
			if (linked.length === 0) {
				await goto(resolve(CONNECT_PATH), { replace: true });
				return;
			}
			if (!billing.hasCard) {
				await goto(resolve(CARD_PATH as '/'), { replace: true });
				return;
			}
			askingSource = !isStarted(form);
			idGate = 'passed';
		} catch (error) {
			idFailure = error;
			idGate = 'error';
		}
	}

	onMount(() => {
		void checkId();
		return () => {
			left = true;
		};
	});
	const formStorageKey = newListingFormKey(ctx.auth.userId ?? '');

	let form = $state(restoreListingForm(readSavedForm()));
	let errors = $state<ListingFormErrors>({});
	let message = $state('');
	let saving = $state(false);
	let locating = $state(false);
	let formElement = $state<HTMLFormElement>();
	let heading = $state<HTMLHeadingElement>();
	let stepIndex = $state(0);
	let typingAddress = $state(false);

	const stepIds = LISTING_STEPS.map((step) => step.id);
	const STEP_ICONS = {
		place: null,
		access: null,
		address: null,
		space: 'size',
		story: 'price'
	} as const;
	const COUNTS = [
		{ field: 'maxGuests', label: 'Guests', limits: { min: 1, max: 50, step: 1 } },
		{ field: 'bedrooms', label: 'Bedrooms', limits: { min: 0, max: 50, step: 1 } },
		{ field: 'beds', label: 'Beds', limits: { min: 1, max: 100, step: 1 } },
		{ field: 'bathrooms', label: 'Bathrooms', limits: { min: 0.5, max: 50, step: 0.5 } },
		{ field: 'minimumAge', label: 'Minimum age', limits: { min: 18, max: 99, step: 1 } }
	] as const;
	const current = $derived(LISTING_STEPS[stepIndex] ?? LISTING_STEPS[0]);
	const isLastStep = $derived(stepIndex === LISTING_STEPS.length - 1);
	const stepIcon = $derived(STEP_ICONS[current.id]);
	const submitLabel = $derived(isLastStep ? 'Save draft' : 'Continue');
	const showAddressFields = $derived(typingAddress || form.line1 !== '' || form.city !== '');
	const share = $derived(filledShare(form, current.fields, stepErrors(form, current)));

	function readSavedForm(): string | null {
		try {
			return localStorage.getItem(formStorageKey);
		} catch {
			return null;
		}
	}

	$effect(() => {
		const snapshot = JSON.stringify(form);
		try {
			localStorage.setItem(formStorageKey, snapshot);
		} catch {
			return;
		}
	});

	function forgetForm() {
		try {
			localStorage.removeItem(formStorageKey);
		} catch {
			return;
		}
	}

	function readPosition(): Promise<GeolocationCoordinates> {
		return new Promise((resolvePosition, reject) => {
			navigator.geolocation.getCurrentPosition(({ coords }) => {
				resolvePosition(coords);
			}, reject);
		});
	}

	function placePin(latitude: number, longitude: number) {
		form.latitude = latitude.toFixed(COORDINATE_DECIMALS);
		form.longitude = longitude.toFixed(COORDINATE_DECIMALS);
		errors = { ...errors, latitude: undefined, longitude: undefined };
		message = '';
	}

	function useAiListing(fields: AiListingFields) {
		Object.assign(form, fields);
		errors = {};
		message = '';
		void showStep(stepIndex + 1);
	}

	function useSuggestion({ address, latitude, longitude }: AddressSuggestion) {
		Object.assign(form, address);
		errors = {};
		placePin(latitude, longitude);
		typingAddress = true;
	}

	async function fillAddressFromLocation() {
		locating = true;
		message = '';
		try {
			const { latitude, longitude } = await readPosition();
			placePin(latitude, longitude);
			const found = await lookUpAddress(latitude, longitude).catch(() => null);
			if (found) Object.assign(form, found);
			else message = 'Address not found. Type it below.';
		} catch {
			message = 'Could not read your location. Search for your address.';
		} finally {
			typingAddress = true;
			locating = false;
		}
	}

	async function pinTypedAddress() {
		const typed = [form.line1, form.city, form.region, form.postalCode, form.countryCode]
			.filter(Boolean)
			.join(', ');
		locating = true;
		const [match] = await searchAddresses(typed).catch(() => []);
		locating = false;
		if (!match) {
			message = PIN_MISSING;
			return;
		}
		placePin(match.latitude, match.longitude);
		message = 'Check the pin on the map, then continue.';
	}

	function saveAndExit() {
		void goto(resolve('/hosting/listings'));
	}

	async function focusFirstError() {
		await tick();
		formElement
			?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] button:enabled')
			?.focus();
	}

	async function showStep(index: number) {
		stepIndex = index;
		message = '';
		await tick();
		heading?.focus({ preventScroll: true });
	}

	async function goBack() {
		if (stepIndex > 0) return showStep(stepIndex - 1);
		askingSource = true;
		await tick();
		document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
	}

	async function refuse(found: ListingFormErrors) {
		errors = found;
		message = 'Check the highlighted fields.';
		await focusFirstError();
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (saving || locating) return;
		message = '';
		if (current.id === 'address') {
			if (!showAddressFields) {
				typingAddress = true;
				return;
			}
			const unpinned = !form.latitude || !form.longitude;
			if (unpinned && form.line1.trim() && form.city.trim()) return pinTypedAddress();
		}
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
	<ListingTopBar onexit={saveAndExit} />
	{#if idGate === 'checking'}
		<main class="content gate"><BrandLoader message="Getting your listing form ready" /></main>
	{:else if idGate === 'error'}
		<main class="content gate"><ProblemScreen error={idFailure} onretry={checkId} /></main>
	{:else if askingSource}
		<main class="content"><ListingSource {linked} /></main>
	{:else}
		<main class="content">
			<header class="intro" class:wide={current.id === 'address'}>
				{#if stepIcon}
					{#key current.id}
						<HostIcon name={stepIcon} size={56} />
					{/key}
				{/if}
				<h1 bind:this={heading} tabindex="-1">{current.heading}</h1>
				{#if current.lede}<p class="lede">{current.lede}</p>{/if}
			</header>

			<form
				class:wide={current.id === 'address'}
				bind:this={formElement}
				onsubmit={submit}
				novalidate
			>
				<div class="fields">
					<StepStage step={current.id} order={stepIds}>
						{#snippet children(id)}
							<div class="group">
								{#if id === 'place'}
									<ChoiceTiles
										legend="Property type"
										name="propertyType"
										options={PROPERTY_TYPES}
										bind:value={form.propertyType}
									/>
									<AiListingHelper onfill={useAiListing} />
								{:else if id === 'access'}
									<ChoiceTiles
										legend="What guests get"
										name="type"
										options={LISTING_TYPES}
										bind:value={form.type}
									/>
								{:else if id === 'address'}
									<div class="locate">
										<div class="entry">
											<AddressSearch onselect={useSuggestion} />
											<Button
												variant="secondary"
												size="md"
												loading={locating}
												onclick={fillAddressFromLocation}
											>
												Use my location
											</Button>
											{#if !showAddressFields}
												<Button
													variant="ghost"
													size="md"
													disabled={locating}
													onclick={() => {
														typingAddress = true;
													}}
												>
													Enter it by hand
												</Button>
											{/if}
										</div>
										<div class="where">
											<AddressMap
												latitude={form.latitude}
												longitude={form.longitude}
												onpick={placePin}
											/>
										</div>
										{#if showAddressFields}
											<div class="details">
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
											</div>
										{/if}
									</div>
								{:else if id === 'space'}
									<div class="counts">
										{#each COUNTS as count (count.field)}
											<CountStepper
												label={count.label}
												limits={count.limits}
												error={errors[count.field]}
												bind:value={form[count.field]}
											/>
										{/each}
									</div>
								{:else if id === 'story'}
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

				<ListingStepBar
					fills={detailsFills(stepIndex, LISTING_STEPS.length, share)}
					label={`Step ${stepIndex + 1} of ${LISTING_STEPS.length}: ${current.heading}`}
				>
					{#snippet note()}
						<ErrorToast {message} />
					{/snippet}
					{#snippet back()}
						<Button variant="ghost" size="md" disabled={saving} onclick={goBack}>Back</Button>
					{/snippet}
					<Button type="submit" variant="primary" size="md" loading={saving}>
						{submitLabel}
					</Button>
				</ListingStepBar>
			</form>
		</main>
	{/if}
</div>

<style>
	.gate {
		align-items: center;
		justify-content: center;
		gap: 16px;
		padding: 24px;
		text-align: center;
	}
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
		overflow: hidden;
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
		padding-top: 8px;
	}
	.intro,
	.fields {
		box-sizing: border-box;
		width: min(100%, calc(560px + 2 * var(--bg-page-x)));
		margin-inline: auto;
		padding-inline: var(--bg-page-x);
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
	.locate {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
	}
	.entry,
	.details {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.where {
		height: 260px;
		min-width: 0;
	}
	@media (min-width: 900px) {
		.intro.wide,
		.wide .fields {
			width: min(100%, calc(1120px + 2 * var(--bg-page-x)));
		}
		.locate {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
			grid-template-areas:
				'entry map'
				'details map';
			grid-template-rows: auto 1fr;
			align-items: start;
			gap: 12px 24px;
		}
		.entry {
			grid-area: entry;
		}
		.details {
			grid-area: details;
		}
		.where {
			grid-area: map;
			position: sticky;
			top: 16px;
			height: min(52dvh, 520px);
		}
	}
	.intro :global(.prompt) {
		margin-top: 16px;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.counts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}
	@media (min-width: 721px) {
		.counts {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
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
</style>
