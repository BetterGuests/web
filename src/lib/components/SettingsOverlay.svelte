<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { readField } from '#lib/api/json.ts';
	import {
		Avatar,
		Banner,
		Button,
		ProviderMark,
		Row,
		TextField,
		Toggle
	} from '#lib/brand/index.ts';
	import { clerkMessage } from '#lib/auth/errors.ts';
	import { connectProvider } from '#lib/auth/linkMethods.ts';
	import { getPersonaEnvironmentId } from '#lib/auth/personaConfig.ts';
	import { deleteIdData } from '#lib/auth/persona.ts';
	import { providerLabel } from '#lib/auth/providers.ts';
	import {
		BIO_MAX,
		DETAIL_MAX,
		cleanProfileDetails,
		readProfileDetails
	} from '#lib/auth/profileDetails.ts';
	import type { Provider } from '#lib/auth/types.ts';
	import { loadVerification, verification } from '#lib/auth/verificationState.svelte.ts';
	import AddContactModal from '#lib/components/AddContactModal.svelte';
	import IdCheck from '#lib/components/IdCheck.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import Stamp from '#lib/components/Stamp.svelte';
	import {
		closeSettings,
		settingsOverlay,
		type SettingsTab
	} from '#lib/ui/settingsOverlay.svelte.ts';

	type PreferenceKey = 'booking' | 'tasks' | 'messages';

	interface NavItem {
		tab: SettingsTab;
		label: string;
		icon: string;
	}

	interface NotificationRow {
		key: PreferenceKey;
		label: string;
		sub: string;
	}

	const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
	const DELETE_PHRASE = 'delete';
	const ID_DATA_DELETE_FAILURE =
		'We could not delete your ID check data. Nothing was changed. Try again in a moment.';
	const VERIFY_URL = '/verify?next=/account';
	const SAVED_NOTICE_MS = 4000;
	const CONNECTABLE_PROVIDERS: Provider[] = ['google', 'apple', 'facebook'];

	const NAV: NavItem[] = [
		{ tab: 'profile', label: 'Profile', icon: 'profile' },
		{ tab: 'verification', label: 'ID verification', icon: 'idscan' },
		{ tab: 'account', label: 'Account details', icon: 'gear' },
		{ tab: 'notifications', label: 'Notifications', icon: 'bell' }
	];

	const NOTIFICATION_ROWS: NotificationRow[] = [
		{
			key: 'booking',
			label: 'Booking updates',
			sub: 'Confirmations, changes and check-in details.'
		},
		{
			key: 'tasks',
			label: 'Task approvals',
			sub: 'When a host approves or asks about your clean-up.'
		},
		{ key: 'messages', label: 'Messages', sub: 'New messages from hosts.' }
	];

	const ctx = useClerkContext();
	const user = $derived(ctx.user);

	let dialog = $state<HTMLDialogElement>();

	let firstName = $state('');
	let lastName = $state('');
	let bio = $state('');
	let work = $state('');
	let lives = $state('');
	let saving = $state(false);
	let profileError = $state('');
	let profileSaved = $state(false);
	let savedTimer: ReturnType<typeof setTimeout> | undefined;

	let photoBusy = $state(false);
	let photoError = $state('');
	let photoInput = $state<HTMLInputElement>();

	let changeIdOpen = $state(false);
	const canChangeId = getPersonaEnvironmentId() !== '';

	let prefs = $state({ booking: true, tasks: true, messages: true });
	let prefsError = $state('');

	let addKind = $state<'email' | 'phone'>('email');
	let addOpen = $state(false);
	let linkingProvider = $state('');
	let linkError = $state('');

	let deleteOpen = $state(false);
	let deletePhrase = $state('');
	let deleting = $state(false);
	let deleteError = $state('');

	const fullName = $derived(user?.fullName?.trim() ?? '');
	const photoSrc = $derived(user?.hasImage ? user.imageUrl : undefined);
	const emails = $derived(user?.emailAddresses ?? []);
	const phones = $derived(user?.phoneNumbers ?? []);
	const providers = $derived(user?.externalAccounts ?? []);
	const hasSignInMethods = $derived(emails.length + phones.length + providers.length > 0);
	const canAddEmail = $derived(emails.length === 0);
	const canAddPhone = $derived(phones.length === 0);
	const connectedProviders = $derived(
		new Set(providers.map((account) => providerKey(account.provider)))
	);
	const connectableProviders = $derived(
		CONNECTABLE_PROVIDERS.filter((provider) => !connectedProviders.has(provider))
	);
	const canDelete = $derived(user?.deleteSelfEnabled ?? false);
	const deleteConfirmed = $derived(deletePhrase.trim().toLowerCase() === DELETE_PHRASE);
	const saved = $derived(readProfileDetails(user?.unsafeMetadata));
	const dirty = $derived(
		firstName.trim() !== (user?.firstName ?? '') ||
			lastName.trim() !== (user?.lastName ?? '') ||
			bio.trim() !== saved.bio ||
			work.trim() !== saved.work ||
			lives.trim() !== saved.lives
	);
	const title = $derived(NAV.find((item) => item.tab === settingsOverlay.tab)?.label ?? '');

	function providerKey(provider: string): string {
		return provider.replace(/^oauth_/, '');
	}

	function seed() {
		const current = ctx.user;
		if (!current) return;
		firstName = current.firstName ?? '';
		lastName = current.lastName ?? '';
		const details = readProfileDetails(current.unsafeMetadata);
		bio = details.bio;
		work = details.work;
		lives = details.lives;
		const notifications = readField(current.unsafeMetadata, 'notifications');
		prefs = {
			booking: readField(notifications, 'booking') !== false,
			tasks: readField(notifications, 'tasks') !== false,
			messages: readField(notifications, 'messages') !== false
		};
		profileError = '';
		profileSaved = false;
		photoError = '';
	}

	$effect(() => {
		if (!dialog) return;
		if (settingsOverlay.open && !dialog.open) {
			seed();
			dialog.showModal();
		}
		if (!settingsOverlay.open && dialog.open) dialog.close();
	});

	function handleBackdrop(event: MouseEvent) {
		if (event.target === dialog) closeSettings();
	}

	async function saveMetadata(patch: Record<string, unknown>) {
		if (!user) return;
		await user.updateMetadata({ unsafeMetadata: { ...user.unsafeMetadata, ...patch } });
	}

	async function saveProfile(event: SubmitEvent) {
		event.preventDefault();
		if (!user || saving || !dirty) return;
		clearTimeout(savedTimer);
		profileSaved = false;
		profileError = '';
		if (!firstName.trim()) {
			profileError = 'Add your first name so hosts know who is coming.';
			return;
		}
		saving = true;
		try {
			await user.update({ firstName: firstName.trim(), lastName: lastName.trim() });
			await saveMetadata({ profile: cleanProfileDetails({ bio, work, lives }) });
			seed();
			profileSaved = true;
			savedTimer = setTimeout(() => (profileSaved = false), SAVED_NOTICE_MS);
		} catch (error) {
			profileError = clerkMessage(error, 'We could not save your profile. Try again.');
		} finally {
			saving = false;
		}
	}

	async function changePhoto(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		input.value = '';
		if (!file || !user) return;
		photoError = '';
		if (!file.type.startsWith('image/')) {
			photoError = 'Pick a photo file, like a JPG or PNG.';
			return;
		}
		if (file.size > MAX_PHOTO_BYTES) {
			photoError = 'That photo is too big. Pick one under 10 MB.';
			return;
		}
		photoBusy = true;
		try {
			await user.setProfileImage({ file });
		} catch (error) {
			photoError = clerkMessage(error, 'We could not update your photo. Try again.');
		} finally {
			photoBusy = false;
		}
	}

	async function savePreference(key: PreferenceKey, value: boolean) {
		if (!user) return;
		prefsError = '';
		try {
			await saveMetadata({ notifications: { ...prefs, [key]: value } });
		} catch (error) {
			prefs[key] = !value;
			prefsError = clerkMessage(error, 'We could not save that. Try again.');
		}
	}

	function openAdd(kind: 'email' | 'phone') {
		addKind = kind;
		linkError = '';
		addOpen = true;
	}

	async function connect(provider: Provider) {
		if (!user || linkingProvider) return;
		linkError = '';
		linkingProvider = provider;
		try {
			await connectProvider(user, provider, `${window.location.origin}/account`);
		} catch (error) {
			linkError = clerkMessage(error, `We could not connect ${providerLabel(provider)}.`);
			linkingProvider = '';
		}
	}

	function idChangeVerified() {
		changeIdOpen = false;
		void loadVerification();
	}

	function openDelete() {
		deletePhrase = '';
		deleteError = '';
		deleteOpen = true;
	}

	async function deleteAccount() {
		if (!user || !deleteConfirmed || deleting) return;
		deleting = true;
		deleteError = '';
		try {
			await deleteIdData();
		} catch {
			deleteError = ID_DATA_DELETE_FAILURE;
			deleting = false;
			return;
		}
		try {
			await user.delete();
		} catch (error) {
			deleteError = clerkMessage(
				error,
				'We could not delete your account. Sign in again, then try once more.'
			);
			deleting = false;
			return;
		}
		try {
			await ctx.clerk?.signOut({ redirectUrl: '/' });
		} catch {
			await goto(resolve('/'));
		}
	}
</script>

<dialog
	bind:this={dialog}
	class="overlay"
	aria-label="Settings"
	onclose={closeSettings}
	onclick={handleBackdrop}
>
	<div class="shell">
		<nav class="side" aria-label="Settings sections">
			<button type="button" class="close" aria-label="Close settings" onclick={closeSettings}>
				<Icon name="close" size={22} />
			</button>
			<div class="tabs" role="tablist" aria-orientation="vertical">
				{#each NAV as item (item.tab)}
					<button
						type="button"
						role="tab"
						class="tab"
						class:on={settingsOverlay.tab === item.tab}
						aria-selected={settingsOverlay.tab === item.tab}
						onclick={() => {
							settingsOverlay.tab = item.tab;
						}}
					>
						<Icon name={item.icon} size={22} />
						<span>{item.label}</span>
					</button>
				{/each}
			</div>
		</nav>

		<div class="panel" role="tabpanel" aria-label={title}>
			<h2 class="title">{title}</h2>

			{#if user}
				{#if settingsOverlay.tab === 'profile'}
					<form class="stack" onsubmit={saveProfile}>
						<div class="photo-row">
							<div class="fields">
								<TextField
									label="First name"
									autocomplete="given-name"
									required
									bind:value={firstName}
								/>
								<TextField label="Last name" autocomplete="family-name" bind:value={lastName} />
							</div>
							<button
								type="button"
								class="photo"
								aria-label="Change your photo"
								disabled={photoBusy}
								onclick={() => photoInput?.click()}
							>
								<Avatar name={fullName} src={photoSrc} size="lg" />
								<span class="photo-tag">{photoBusy ? 'Saving…' : 'Edit'}</span>
							</button>
							<input
								bind:this={photoInput}
								class="file"
								type="file"
								accept="image/*"
								tabindex="-1"
								aria-hidden="true"
								onchange={changePhoto}
							/>
						</div>
						{#if photoError}<Banner tone="error">{photoError}</Banner>{/if}

						<label class="area">
							<span class="area-head">
								<span>About you</span>
								<span class="count">{bio.length}/{BIO_MAX}</span>
							</span>
							<textarea
								rows="4"
								maxlength={BIO_MAX}
								placeholder="A line or two for hosts and guests."
								bind:value={bio}></textarea>
						</label>
						<TextField label="My work" maxlength={DETAIL_MAX} bind:value={work} />
						<TextField label="Where I live" maxlength={DETAIL_MAX} bind:value={lives} />

						{#if profileError}<Banner tone="error">{profileError}</Banner>{/if}
						{#if profileSaved}<Banner tone="success">Your profile is saved.</Banner>{/if}
						<div class="actions">
							<Button type="submit" loading={saving} disabled={!dirty}>Save changes</Button>
						</div>
					</form>
				{:else if settingsOverlay.tab === 'verification'}
					<div class="stack">
						<div class="card pad">
							{#if verification.phase === 'loading'}
								<p class="body" role="status">Checking your verification.</p>
							{:else if verification.phase === 'error'}
								<Banner tone="error" title="We could not load this">{verification.error}</Banner>
								<Button variant="secondary" size="md" onclick={loadVerification}>Try again</Button>
							{:else if verification.phase === 'verified'}
								<p class="status good">
									<Stamp size={20} color="var(--bg-verified-ink)" />
									Verified
								</p>
								<p class="body">You can earn money back on your stays.</p>
								{#if canChangeId}
									<Button
										variant="secondary"
										size="md"
										onclick={() => {
											changeIdOpen = true;
										}}>Change my ID</Button
									>
								{/if}
							{:else if verification.phase === 'review'}
								<p class="status">In review</p>
								<p class="body">
									We are looking at your ID. This can take a day or so. You do not need to do
									anything.
								</p>
								{#if canChangeId}
									<Button
										variant="secondary"
										size="md"
										onclick={() => {
											changeIdOpen = true;
										}}>Use a different ID</Button
									>
								{/if}
							{:else if verification.phase === 'stale'}
								<p class="status">Time to verify again</p>
								<p class="body">
									Your last ID check is more than a year old. Check your ID again to keep booking.
								</p>
								{#if canChangeId}
									<Button
										size="md"
										onclick={() => {
											changeIdOpen = true;
										}}>Verify again</Button
									>
								{/if}
							{:else if verification.phase === 'failed'}
								<p class="status bad">We could not check your ID</p>
								<p class="body">Use a clear photo in good light, then try again.</p>
								<Button href={VERIFY_URL} size="md">Try again</Button>
							{:else}
								<p class="status">Not verified</p>
								<p class="body">Verify to earn money back on your stays.</p>
								<Button href={VERIFY_URL} size="md">Verify my ID</Button>
							{/if}
						</div>
					</div>
				{:else if settingsOverlay.tab === 'account'}
					<div class="stack">
						<div class="card list">
							{#each emails as email, index (email.id)}
								<Row
									divider={index > 0}
									label={email.emailAddress}
									sub={email.id === user.primaryEmailAddressId ? 'Email, primary' : 'Email'}
									value={email.verification.status === 'verified' ? 'Verified' : 'Not verified'}
									tone={email.verification.status === 'verified' ? 'green' : 'muted'}
								>
									{#snippet leading()}<Icon name="mail" />{/snippet}
								</Row>
							{/each}
							{#each phones as phone, index (phone.id)}
								<Row
									divider={emails.length + index > 0}
									label={phone.phoneNumber}
									sub={phone.id === user.primaryPhoneNumberId ? 'Phone, primary' : 'Phone'}
									value={phone.verification.status === 'verified' ? 'Verified' : 'Not verified'}
									tone={phone.verification.status === 'verified' ? 'green' : 'muted'}
								>
									{#snippet leading()}<Icon name="phone" />{/snippet}
								</Row>
							{/each}
							{#each providers as account, index (account.id)}
								<Row
									divider={emails.length + phones.length + index > 0}
									label={providerLabel(providerKey(account.provider))}
									sub={account.emailAddress || 'Connected login'}
									value="Connected"
									tone="green"
								>
									{#snippet leading()}
										<ProviderMark provider={providerKey(account.provider) as Provider} />
									{/snippet}
								</Row>
							{/each}
							{#if !hasSignInMethods}
								<Row divider={false} label="No sign-in methods yet" sub="Add one below." />
							{/if}
						</div>

						<h3 class="subhead">Add another way to sign in</h3>
						<div class="card list">
							{#if canAddEmail}
								<Row
									divider={false}
									label="Add an email"
									sub="Sign in with a code sent to it."
									onclick={() => {
										openAdd('email');
									}}
								>
									{#snippet leading()}<Icon name="mail" />{/snippet}
								</Row>
							{/if}
							{#if canAddPhone}
								<Row
									divider={canAddEmail}
									label="Add a phone number"
									sub="Sign in with a text code."
									onclick={() => {
										openAdd('phone');
									}}
								>
									{#snippet leading()}<Icon name="phone" />{/snippet}
								</Row>
							{/if}
							{#each connectableProviders as provider, index (provider)}
								<Row
									divider={canAddEmail || canAddPhone || index > 0}
									label="Connect {providerLabel(provider)}"
									sub="Sign in with one tap."
									disabled={linkingProvider !== ''}
									onclick={() => connect(provider)}
								>
									{#snippet leading()}<ProviderMark {provider} />{/snippet}
								</Row>
							{/each}
						</div>
						{#if linkError}<Banner tone="error">{linkError}</Banner>{/if}
						<p class="note">
							Every method you add signs in to this same account. To remove one, contact support.
						</p>

						<div class="card list">
							{#if canDelete}
								<button type="button" class="delete-row" onclick={openDelete}>
									<span class="delete-text">
										<span class="delete-label">Delete account</span>
										<span class="delete-sub">Remove your profile and sign-in for good.</span>
									</span>
								</button>
							{:else}
								<Row
									divider={false}
									label="Delete account"
									sub="This is turned off for your account. Contact support to remove it."
								/>
							{/if}
						</div>
					</div>
				{:else}
					<div class="stack">
						<div class="card list">
							{#each NOTIFICATION_ROWS as row, index (row.key)}
								<Toggle
									divider={index > 0}
									label={row.label}
									sub={row.sub}
									bind:checked={prefs[row.key]}
									onchange={(checked: boolean) => savePreference(row.key, checked)}
								/>
							{/each}
						</div>
						{#if prefsError}<Banner tone="error">{prefsError}</Banner>{/if}
					</div>
				{/if}
			{/if}
		</div>
	</div>
</dialog>

<AddContactModal bind:open={addOpen} kind={addKind} {user} />

<Modal bind:open={changeIdOpen} title="Change your ID" narrow onclose={loadVerification}>
	{#if changeIdOpen}
		<IdCheck
			environmentId={getPersonaEnvironmentId()}
			replace
			onverified={idChangeVerified}
			onageneeded={() => (changeIdOpen = false)}
		/>
	{/if}
</Modal>

<Modal bind:open={deleteOpen} title="Delete account" narrow>
	<div class="confirm">
		<div class="danger-hero" role="alert">
			<span class="danger-icon"><Icon name="warn" size={26} /></span>
			<div class="danger-copy">
				<p class="danger-title">This cannot be undone</p>
				<ul class="danger-list">
					<li>Your profile, banner and photo are removed</li>
					<li>Your saved stays and wishlists are lost</li>
					<li>Your ID check data is deleted from our provider</li>
					<li>You are signed out everywhere</li>
				</ul>
			</div>
		</div>
		<TextField label="Type delete to confirm" bind:value={deletePhrase} autocomplete="off" />
		{#if deleteError}<Banner tone="error">{deleteError}</Banner>{/if}
		<button
			type="button"
			class="destroy"
			disabled={!deleteConfirmed || deleting}
			onclick={deleteAccount}
		>
			{deleting ? 'Deleting…' : 'Delete my account forever'}
		</button>
		<Button variant="secondary" disabled={deleting} onclick={() => (deleteOpen = false)}>
			Keep my account
		</Button>
	</div>
</Modal>

<style>
	:global(body:has(dialog.overlay[open])) {
		overflow: hidden;
	}
	.overlay {
		position: fixed;
		inset: 0;
		box-sizing: border-box;
		width: min(1040px, calc(100% - 32px));
		max-width: none;
		height: min(760px, calc(100dvh - 32px));
		max-height: none;
		margin: auto;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: 36px;
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-floating);
	}
	.overlay::backdrop {
		background: rgba(21, 18, 15, 0.6);
	}
	.shell {
		display: grid;
		grid-template-columns: 260px minmax(0, 1fr);
		height: 100%;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 24px 16px;
		border-right: 1px solid var(--bg-hairline);
		background: var(--bg-ground);
	}
	.close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		margin-left: 4px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.tabs {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.tab {
		display: flex;
		align-items: center;
		gap: 14px;
		box-sizing: border-box;
		width: 100%;
		min-height: 52px;
		padding: 0 16px;
		border: 0;
		border-radius: 18px;
		background: transparent;
		color: var(--bg-ink-2);
		font: inherit;
		font-size: 16px;
		text-align: left;
		cursor: pointer;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.tab.on {
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font-weight: 500;
	}
	.close:focus-visible,
	.tab:focus-visible,
	.photo:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.tab:hover,
		.close:hover {
			background: var(--bg-sunken);
			color: var(--bg-ink);
		}
	}
	.panel {
		display: flex;
		flex-direction: column;
		gap: 24px;
		min-width: 0;
		padding: 32px 40px 40px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.title {
		margin: 0;
		font-size: 28px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 16px;
		max-width: 640px;
	}
	.photo-row {
		display: flex;
		align-items: flex-start;
		gap: 20px;
	}
	.fields {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.photo {
		position: relative;
		color: var(--bg-ink);
		display: flex;
		flex: 0 0 auto;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: none;
		cursor: pointer;
	}
	.photo:disabled {
		cursor: default;
	}
	.photo-tag {
		color: var(--bg-ink);
		position: absolute;
		right: -6px;
		bottom: 0;
		padding: 5px 12px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		font-size: 13px;
		font-weight: 500;
	}
	.file {
		display: none;
	}
	.area {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.area-head {
		display: flex;
		justify-content: space-between;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.count {
		font-variant-numeric: tabular-nums;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 16px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		line-height: 1.45;
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
	}
	.card {
		border-radius: 22px;
		background: var(--bg-sunken);
	}
	.pad {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		padding: 20px;
	}
	.list {
		padding: 4px 16px;
	}
	.body {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.subhead {
		margin: 12px 0 0;
		font-size: 15px;
		font-weight: 600;
	}
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.status {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 17px;
		font-weight: 500;
	}
	.status.good {
		color: var(--bg-verified-ink);
	}
	.status.bad {
		color: var(--bg-error);
	}
	.delete-row {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		min-height: 56px;
		padding: 10px 0;
		border: 0;
		background: none;
		color: var(--bg-error);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.delete-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.delete-label {
		font-size: 15px;
	}
	.delete-sub {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.danger-hero {
		display: flex;
		gap: 14px;
		padding: 16px;
		border: 1px solid color-mix(in srgb, var(--bg-danger) 45%, transparent);
		border-radius: 20px;
		background: color-mix(in srgb, var(--bg-danger) 10%, transparent);
	}
	.danger-icon {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-danger);
		color: #ffffff;
	}
	.danger-title {
		margin: 2px 0 6px;
		font-size: 17px;
		font-weight: 600;
	}
	.danger-list {
		margin: 0;
		padding-left: 18px;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
	}
	.destroy {
		height: 56px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-danger);
		color: #ffffff;
		font: inherit;
		font-size: 17px;
		font-weight: 600;
		cursor: pointer;
		transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
	}
	.destroy:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.destroy:not(:disabled):hover {
		opacity: 0.9;
	}
	.destroy:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.confirm {
		--bg-danger: #c62d1f;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	@media (max-width: 720px) {
		.overlay {
			width: 100%;
			height: 100dvh;
			border-radius: 0;
		}
		.shell {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto minmax(0, 1fr);
		}
		.side {
			flex-direction: row;
			align-items: center;
			gap: 8px;
			padding: 12px;
			border-right: 0;
			border-bottom: 1px solid var(--bg-hairline);
		}
		.tabs {
			flex-direction: row;
			overflow-x: auto;
			scrollbar-width: none;
		}
		.tab {
			flex: 0 0 auto;
			width: auto;
			min-height: 44px;
			white-space: nowrap;
		}
		.panel {
			padding: 24px 20px 32px;
		}
		.photo-row {
			flex-direction: column-reverse;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.tab:active :global(.icon),
		.close:active :global(.icon) {
			transform: scale(0.82);
		}
		.overlay[open] {
			animation: overlay-in 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
		}
	}
	@keyframes overlay-in {
		from {
			opacity: 0;
			transform: translateY(16px) scale(0.98);
		}
	}
</style>
