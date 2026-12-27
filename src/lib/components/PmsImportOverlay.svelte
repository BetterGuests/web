<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { importPmsPlaces, previewPmsPlaces, startPmsSignIn } from '#lib/api/pms.ts';
	import { idCheckPath, needsIdCheck } from '#lib/auth/hostGate.ts';
	import { getVerificationStatus } from '#lib/api/verificationStatus.ts';
	import { BrandLoader, Button, Checkbox, TextField } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import PmsSuggestion from '#lib/components/PmsSuggestion.svelte';
	import ProgressPanel from '#lib/components/ProgressPanel.svelte';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { CONTACT_SUPPORT } from '#lib/content/contacts.ts';
	import { guideFor } from '#lib/content/pmsGuides.ts';
	import {
		canConnect,
		FAVORITE_PROVIDER,
		PMS_PROVIDERS,
		type PmsProvider
	} from '#lib/content/pmsProviders.ts';
	import { PROPERTY_TYPES } from '#lib/stays/listingForm.ts';
	import { rememberHostListing } from '#lib/stays/hostListings.ts';
	import { toggleAll } from '#lib/ui/selection.ts';
	import {
		answerBodies,
		asSentence,
		askedFields,
		candidateNote,
		importLabel,
		inBatches,
		isAnswered,
		needsNoChoice,
		readyIds,
		selectableIds,
		type PmsAnswerField,
		type PmsAnswers,
		type PmsCandidate,
		type PmsOutcome
	} from '#lib/stays/pmsImport.ts';
	import { copyTotals, isCopying } from '#lib/stays/photoCopies.ts';
	import { followPhotoCopying, photoCopying } from '#lib/stays/photoCopying.svelte.ts';
	import { forgetSavedToken, loadPmsSignIns, pmsSignIns } from '#lib/stays/pmsSignIns.svelte.ts';

	interface Props {
		open: boolean;
		start?: PmsProvider | null;
		pass?: string;
		onimported?: ((imported: readonly PmsOutcome[], allDone: boolean) => void) | undefined;
	}

	let { open = $bindable(false), start = null, pass = '', onimported }: Props = $props();

	type Step = 'pick' | 'connect' | 'choose' | 'done';
	type IdGate = 'checking' | 'needed' | 'passed';

	const upTo = (count: number, step: number) =>
		Array.from({ length: count }, (_, index) => {
			const value = String((index + 1) * step);
			return { value, label: value };
		});
	const ANSWER_CHOICES: Record<
		PmsAnswerField,
		{ label: string; options: readonly { value: string; label: string }[] }
	> = {
		propertyType: { label: 'Property type', options: PROPERTY_TYPES },
		beds: { label: 'Beds', options: upTo(30, 1) },
		bathrooms: { label: 'Bathrooms', options: upTo(30, 0.5) }
	};

	const SYSTEM_SWITCHED_OFF = 'that property system is not supported';

	const ctx = useClerkContext();

	let step = $state<Step>('pick');
	let idGate = $state<IdGate>('checking');
	let provider = $state<PmsProvider | null>(null);
	let account = $state('');
	let secret = $state('');
	let candidates = $state<PmsCandidate[]>([]);
	let chosen = $state<string[]>([]);
	let answers = $state<Record<string, PmsAnswers>>({});
	let outcomes = $state<PmsOutcome[]>([]);
	let busy = $state(false);
	let usingSaved = $state(false);
	let bringing = $state({ done: 0, total: 0 });
	const copying = $derived(isCopying(photoCopying.copies));
	const copied = $derived(copyTotals(photoCopying.copies));
	let message = $state('');

	const title = $derived.by(() => {
		if (idGate !== 'passed') return 'Have a property system?';
		if (usingSaved) return 'Choose your places';
		if (step === 'connect') return `Connect ${provider?.name ?? ''}`;
		if (step === 'choose') return 'Choose your places';
		if (step === 'done') return 'Your places';
		return 'Where are your places?';
	});
	const listed = $derived(
		candidates.filter((entry) => entry.state !== 'needs_details' || entry.askable)
	);
	const importable = $derived(
		candidates.filter((entry) => entry.state === 'ready' || entry.askable)
	);
	const unfinished = $derived(
		candidates.filter((entry) => entry.state === 'needs_details' && !entry.askable)
	);
	const selectable = $derived(selectableIds(candidates, answers));
	const allSelected = $derived(selectable.every((id) => chosen.includes(id)));
	const imported = $derived(outcomes.filter((outcome) => outcome.state === 'imported'));

	async function checkId() {
		idGate = 'checking';
		message = '';
		try {
			idGate = needsIdCheck(await getVerificationStatus()) ? 'needed' : 'passed';
		} catch (error) {
			message =
				failureOf(error).message ||
				'We couldn’t check your account. Make sure the account ID is right, then check again.';
		}
	}

	const hasSavedKey = (system: PmsProvider) =>
		Boolean(system.connection?.kept) && pmsSignIns.saved.includes(system.id);

	async function begin() {
		const signInsLoaded = loadPmsSignIns();
		await checkId();
		if (idGate !== 'passed' || !start || busy) return;
		pick(start);
		if (pass) {
			secret = pass;
			await search();
			return;
		}
		usingSaved = Boolean(start.connection?.kept);
		await signInsLoaded;
		await searchWithSavedKey();
	}

	async function searchWithSavedKey() {
		usingSaved = open && step === 'connect' && provider !== null && hasSavedKey(provider);
		if (!usingSaved) return;
		await search();
		usingSaved = false;
	}

	$effect(() => {
		if (!open) return;
		untrack(() => {
			void begin();
		});
	});

	$effect(() => {
		if (open && step === 'done' && imported.length > 0) return followPhotoCopying();
		return undefined;
	});

	async function signIn() {
		if (busy || !provider) return;
		busy = true;
		message = '';
		try {
			const address = await startPmsSignIn(provider.id);
			if (!address.startsWith('https://')) throw new Error('unexpected address');
			window.location.assign(address);
		} catch (error) {
			explain(error);
			busy = false;
		}
	}

	async function forget() {
		if (busy || !provider) return;
		busy = true;
		message = '';
		try {
			await forgetSavedToken(provider.id);
		} catch (error) {
			explain(error);
		} finally {
			busy = false;
		}
	}

	function reset() {
		if (busy) return;
		step = 'pick';
		provider = null;
		account = '';
		secret = '';
		candidates = [];
		chosen = [];
		answers = {};
		outcomes = [];
		message = '';
		bringing = { done: 0, total: 0 };
	}

	function close() {
		open = false;
		reset();
	}

	function pick(choice: PmsProvider) {
		if (choice.id !== provider?.id) {
			account = '';
			secret = '';
		}
		provider = choice;
		message = '';
		step = 'connect';
	}

	function goBack() {
		message = '';
		step = step === 'choose' ? 'connect' : 'pick';
	}

	function explain(error: unknown) {
		const agePath = ageConfirmationPath(error, page.url.pathname);
		if (agePath) {
			open = false;
			void goto(resolve(agePath));
			return;
		}
		const { status, message: reason } = failureOf(error);
		if (usingSaved && status === 400)
			message = `Paste your ${provider?.name ?? ''} key to find your places.`;
		else if (status === 400 && reason === SYSTEM_SWITCHED_OFF)
			message = `${provider?.name ?? 'That system'} imports are off right now. We haven’t checked your token. Try again soon.`;
		else if (status === 404) message = 'Importing isn’t switched on yet. Check back soon.';
		else if (status === 429)
			message = 'You’ve tried a few times. Wait a few minutes, then check again.';
		else
			message = reason
				? asSentence(reason)
				: 'That import didn’t go through. Check your account ID, then try again.';
	}

	async function connect(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !provider) return;
		const needsAccount = Boolean(provider.connection?.accountLabel);
		message = '';
		if (!secret.trim() && hasSavedKey(provider)) return searchWithSavedKey();
		if (!secret.trim() || (needsAccount && !account.trim())) {
			message = 'Fill in every field to connect.';
			return;
		}
		await search();
	}

	async function search() {
		if (!provider) return;
		busy = true;
		message = '';
		let importStraightAway = false;
		try {
			candidates = await previewPmsPlaces({ provider: provider.id, account, secret });
			chosen = readyIds(candidates);
			answers = {};
			importStraightAway = open && needsNoChoice(candidates);
			if (!importStraightAway) step = 'choose';
		} catch (error) {
			explain(error);
		} finally {
			busy = false;
		}
		if (importStraightAway) await bringIn();
	}

	function toggle(id: string, on: boolean) {
		const others = chosen.filter((entry) => entry !== id);
		chosen = on ? [...others, id] : others;
	}

	function answer(candidate: PmsCandidate, field: PmsAnswerField, value: string) {
		const given = { ...answers[candidate.id], [field]: value };
		answers = { ...answers, [candidate.id]: given };
		toggle(candidate.id, isAnswered(candidate, given));
	}

	function remember(results: readonly PmsOutcome[]) {
		const userId = ctx.auth.userId;
		if (!userId) return;
		for (const result of results) {
			if (result.state !== 'imported' || !result.listingId) continue;
			rememberHostListing(userId, {
				id: result.listingId,
				title: result.title,
				city: result.city,
				published: false
			});
		}
	}

	async function bringIn() {
		if (busy || !provider || chosen.length === 0) return;
		busy = true;
		message = '';
		const connection = { provider: provider.id, account, secret };
		const total = chosen.length;
		let done = 0;
		try {
			for (const batch of inBatches(chosen)) {
				bringing = { done, total };
				const results = await importPmsPlaces(connection, batch, answerBodies(batch, answers));
				remember(results);
				outcomes = [...outcomes, ...results];
				chosen = chosen.filter((id) => !batch.includes(id));
				done += batch.length;
			}
			account = '';
			secret = '';
			step = 'done';
		} catch (error) {
			explain(error);
			if (outcomes.length > 0) step = 'done';
		} finally {
			busy = false;
			bringing = { done: 0, total: 0 };
			const allDone =
				chosen.length === 0 && outcomes.every((outcome) => outcome.state === 'imported');
			if (imported.length > 0) onimported?.(imported, allDone);
		}
	}
</script>

<Modal
	bind:open
	{title}
	onclose={reset}
	backReplacesClose
	{...!busy && (step === 'connect' || step === 'choose') ? { onback: goBack } : {}}
>
	<div class="flow">
		{#if idGate === 'checking'}
			{#if message}
				<p class="error" role="alert">{message}</p>
				<Button variant="secondary" fullWidth onclick={checkId}>Try again</Button>
			{:else}
				<div class="loading"><BrandLoader message="Checking your account" /></div>
			{/if}
		{:else if idGate === 'needed'}
			<p class="lede">Importing needs an ID check. It lasts a year.</p>
			<Button fullWidth href={resolve(idCheckPath(page.url.pathname))} onclick={close}>
				Verify my ID
			</Button>
		{:else if step === 'pick'}
			<ul class="systems">
				{#each PMS_PROVIDERS as choice (choice.id)}
					<li>
						<button
							type="button"
							class="system"
							onclick={() => {
								pick(choice);
								void searchWithSavedKey();
							}}
						>
							<img src={choice.art} alt="" width="40" height="40" style:background={choice.fill} />
							<span class="what">
								<span>{choice.name}</span>
								{#if choice.id === FAVORITE_PROVIDER}
									<span class="note">Our favorite</span>
								{:else if !canConnect(choice, pmsSignIns.ready)}
									<span class="note">Not yet</span>
								{/if}
							</span>
						</button>
					</li>
				{/each}
			</ul>
			{#if pmsSignIns.saved.length === 0}<PmsSuggestion />{/if}
			<p class="hint">
				<a href="mailto:{CONTACT_SUPPORT}?subject=My%20property%20system">Request another system</a>
			</p>
		{:else if step === 'connect' && usingSaved}
			<div class="loading">
				<BrandLoader message="Finding your places in {provider?.name ?? ''}" />
			</div>
		{:else if step === 'connect' && provider?.connection}
			<ol class="how">
				{#each provider.connection.steps as instruction (instruction)}
					<li>{instruction}</li>
				{/each}
			</ol>
			<form onsubmit={connect} novalidate>
				{#if provider.connection.accountLabel}
					<TextField
						label={provider.connection.accountLabel}
						autocomplete="off"
						spellcheck="false"
						disabled={busy}
						bind:value={account}
					/>
				{/if}
				<TextField
					label={provider.connection.secretLabel}
					type="password"
					autocomplete="off"
					spellcheck="false"
					disabled={busy}
					bind:value={secret}
				/>
				{#if provider.connection.kept}
					<p class="hint">
						We lock your token with a key only our server holds. No one at Better Guests can read
						it, and it is never shown again.
					</p>
				{:else}
					<p class="hint">
						We use these only to read your places and photos for this import. We do not save them.
					</p>
				{/if}
				<ErrorToast {message} />
				<Button type="submit" variant="dark" fullWidth loading={busy}>Find my places</Button>
			</form>
			{#if provider.connection.kept && pmsSignIns.saved.includes(provider.id)}
				<p class="hint" role="status">A {provider.name} token is saved.</p>
				<Button variant="secondary" fullWidth disabled={busy} onclick={forget}>
					Remove saved token
				</Button>
			{/if}
			{#if guideFor(provider.id)}
				<p class="hint">
					<a
						href={resolve('/help/connect/[provider]', { provider: provider.id })}
						target="_blank"
						rel="noopener">Step-by-step guide</a
					>
				</p>
			{/if}
		{:else if step === 'connect' && provider && canConnect(provider, pmsSignIns.ready)}
			<p class="lede">
				Sign in on {provider.name} to let Better Guests read your places.
			</p>
			{#if busy}<p class="hint" role="status">Working…</p>{/if}
			<ErrorToast {message} />
			<Button variant="dark" fullWidth loading={busy} onclick={signIn}>
				Continue to {provider.name}
			</Button>
			{#if guideFor(provider.id)}
				<p class="hint">
					<a
						href={resolve('/help/connect/[provider]', { provider: provider.id })}
						target="_blank"
						rel="noopener">Step-by-step guide</a
					>
				</p>
			{/if}
		{:else if step === 'connect' && provider}
			<p class="lede">
				Guests pay on your system’s own checkout page. {provider.name} does not share that page with us
				yet, so you cannot connect it.
			</p>
			<Button
				variant="dark"
				fullWidth
				href="mailto:{CONTACT_SUPPORT}?subject=I%20use%20{provider.name}"
			>
				Tell us you use it
			</Button>
		{:else if bringing.total > 0}
			<ProgressPanel
				title={bringing.total === 1
					? 'Importing your place'
					: `Importing your ${bringing.total} places`}
				note={`${bringing.done} of ${bringing.total} done`}
				done={bringing.done}
				total={bringing.total}
			/>
		{:else if step === 'choose'}
			{#if candidates.length === 0}
				<p class="lede">We found no places on that {provider?.name} account.</p>
			{:else if listed.length > 0}
				{#if selectable.length > 1}
					<div class="tally">
						<span class="note" role="status">{chosen.length} of {selectable.length} selected</span>
						<Button
							variant="ghost"
							size="sm"
							disabled={busy}
							onclick={() => {
								chosen = toggleAll(chosen, selectable);
							}}
						>
							{allSelected ? 'Clear all' : 'Select all'}
						</Button>
					</div>
				{/if}
				<ul class="rows">
					{#each listed as candidate (candidate.id)}
						<li class="row asking">
							<Checkbox
								checked={chosen.includes(candidate.id)}
								disabled={busy ||
									(candidate.state !== 'ready' && !isAnswered(candidate, answers[candidate.id]))}
								onchange={(on: boolean) => {
									toggle(candidate.id, on);
								}}
							>
								<span class="place">
									{#if candidate.coverUrl}
										<img
											src={candidate.coverUrl}
											alt=""
											width="56"
											height="56"
											loading="lazy"
											referrerpolicy="no-referrer"
										/>
									{/if}
									<span class="what">
										<strong>{candidate.draft.title}</strong>
										<span class="note">{candidateNote(candidate)}</span>
									</span>
								</span>
							</Checkbox>
							{#if candidate.state === 'needs_details'}
								<div class="answers">
									{#each askedFields(candidate) as field (field)}
										<label>
											<span>{ANSWER_CHOICES[field].label}</span>
											<select
												disabled={busy}
												value={answers[candidate.id]?.[field] ?? ''}
												onchange={(event) => {
													answer(candidate, field, event.currentTarget.value);
												}}
											>
												<option value="" disabled>Choose</option>
												{#each ANSWER_CHOICES[field].options as option (option.value)}
													<option value={option.value}>{option.label}</option>
												{/each}
											</select>
										</label>
									{/each}
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
			{#if unfinished.length > 0}
				<p class="note">
					{unfinished.length === 1 ? '1 place is' : `${unfinished.length} places are`} missing details
					in {provider?.name}.
				</p>
			{/if}
			<ErrorToast {message} />
			{#if importable.length > 0}
				<div class="go">
					<Button
						variant="dark"
						fullWidth
						loading={busy}
						disabled={chosen.length === 0}
						onclick={bringIn}
					>
						{importLabel(chosen.length)}
					</Button>
					<p class="hint">We publish each place once its photos are in.</p>
				</div>
			{/if}
		{:else if step === 'done'}
			<p class="lede" role="status">
				{#if imported.length > 0}
					{imported.length === 1 ? '1 place' : `${imported.length} places`} saved. With a price and a
					saved card, each goes live when its photos are in. You can leave while they copy.
				{:else}
					Nothing new was imported.
				{/if}
			</p>
			<ErrorToast {message} />
			{#if copying}
				<ProgressPanel
					title="Copying your photos"
					note={`${copied.saved} of ${copied.total} photos`}
					done={copied.saved}
					total={copied.total}
				/>
			{/if}
			<ul class="rows">
				{#each outcomes as outcome (outcome.id)}
					<li class="row">
						<span class="what">
							<strong>{outcome.title}</strong>
							<span class="note">
								{#if outcome.state === 'imported'}
									{outcome.priceSet ? 'Price copied' : 'Set a price'}
								{:else if outcome.state === 'already_added'}
									Already on Better Guests
								{:else}
									{outcome.message || 'Not imported'}
								{/if}
							</span>
						</span>
					</li>
				{/each}
			</ul>
			{#if imported.length > 0}
				<Button variant="dark" fullWidth href={resolve('/onboarding/photos')} onclick={close}>
					Check photos
				</Button>
			{:else}
				<Button variant="dark" fullWidth onclick={close}>Close</Button>
			{/if}
		{/if}
	</div>
</Modal>

<style>
	.flow,
	form,
	.go {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
		text-align: left;
	}
	.loading {
		display: flex;
		justify-content: center;
		padding: 32px 0;
	}
	p {
		margin: 0;
	}
	.lede {
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.hint,
	.note {
		color: var(--bg-ink-3);
		font-size: 13px;
		font-weight: 400;
		line-height: 1.45;
	}
	.hint a {
		color: var(--bg-ink);
	}
	.error {
		color: var(--bg-error);
		font-size: 14px;
	}
	.systems,
	.rows {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.systems {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 10px;
	}
	.system {
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: 12px;
		border: 0;
		border-radius: var(--bg-radius-nested);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		font-weight: 600;
		text-align: left;
		cursor: pointer;
	}
	.system:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.system:hover {
			box-shadow: inset 0 0 0 1.5px var(--bg-secondary-border-hover);
		}
	}
	.system img {
		flex: 0 0 auto;
		border-radius: 10px;
		object-fit: contain;
		box-shadow: var(--bg-shadow-rest);
	}
	.how {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0;
		padding-left: 20px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 10px 0;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.tally {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.asking {
		flex-direction: column;
		align-items: stretch;
		gap: 8px;
	}
	.place {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}
	.place img {
		flex: 0 0 auto;
		border-radius: 10px;
		background: var(--bg-sunken);
		object-fit: cover;
	}
	.what {
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.what strong {
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 600;
	}
	.answers {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		padding-left: 38px;
	}
	.answers label {
		display: flex;
		flex: 1 1 120px;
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
	select:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.go {
		position: sticky;
		bottom: -32px;
		gap: 8px;
		margin-bottom: -32px;
		padding: 12px 0 32px;
		background: var(--bg-card);
		text-align: center;
	}
</style>
