<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { openAuth } from '#lib/authOverlay.svelte.js';
	import { useClerkContext } from 'svelte-clerk/client';
	import { Avatar, Banner, Button, Divider, Row, TextField, Toggle } from '#lib/brand/index.js';
	import IdCheck from '#lib/IdCheck.svelte';
	import { getPersonaEnvironmentId } from '#lib/onboarding.js';
	import { getVerificationStatus } from '#lib/persona.js';
	import Modal from '#lib/Modal.svelte';
	import SiteHeader from '#lib/SiteHeader.svelte';
	import Stamp from '#lib/Stamp.svelte';

	const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
	const DELETE_PHRASE = 'delete';
	const VERIFY_URL = '/verify?next=/account';
	const SAVED_NOTICE_MS = 4000;

	/** @type {{ key: 'booking' | 'tasks' | 'messages', label: string, sub: string }[]} */
	const NOTIFICATION_ROWS = [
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

	/** @typedef {'loading' | 'error' | 'none' | 'review' | 'failed' | 'stale' | 'verified'} VerifyPhase */

	const ctx = useClerkContext();

	const user = $derived(ctx.user);
	const signedOut = $derived(ctx.auth.userId === null);
	const ready = $derived(ctx.auth.userId !== undefined && ctx.auth.userId !== null && !!user);

	let seededFor = '';
	let firstName = $state('');
	let lastName = $state('');
	let saving = $state(false);
	let profileError = $state('');
	let profileSaved = $state(false);
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let savedTimer;

	let photoBusy = $state(false);
	let photoError = $state('');
	/** @type {HTMLInputElement | undefined} */
	let photoInput = $state();

	let verifyPhase = $state(/** @type {VerifyPhase} */ ('loading'));
	let verifyError = $state('');
	let verifyRequestedFor = '';
	let changeIdOpen = $state(false);
	const canChangeId = getPersonaEnvironmentId() !== '';

	let prefs = $state({ booking: true, tasks: true, messages: true });
	let prefsError = $state('');

	let signingOut = $state(false);
	let signOutError = $state('');

	let deleteOpen = $state(false);
	let deletePhrase = $state('');
	let deleting = $state(false);
	let deleteError = $state('');

	const fullName = $derived(user?.fullName?.trim() || 'Your account');
	const photoSrc = $derived(user?.hasImage ? user.imageUrl : undefined);
	const memberSince = $derived(
		user?.createdAt
			? user.createdAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
			: ''
	);
	const dirty = $derived(
		firstName.trim() !== (user?.firstName ?? '') || lastName.trim() !== (user?.lastName ?? '')
	);
	const emails = $derived(user?.emailAddresses ?? []);
	const phones = $derived(user?.phoneNumbers ?? []);
	const providers = $derived(user?.externalAccounts ?? []);
	const hasSignInMethods = $derived(emails.length + phones.length + providers.length > 0);
	const canDelete = $derived(user?.deleteSelfEnabled ?? false);
	const deleteConfirmed = $derived(deletePhrase.trim().toLowerCase() === DELETE_PHRASE);

	/**
	 * @param {unknown} error
	 * @param {string} fallback
	 */
	function messageFrom(error, fallback) {
		const first = /** @type {{ errors?: { longMessage?: string, message?: string }[] }} */ (error)
			?.errors?.[0];
		return first?.longMessage || first?.message || fallback;
	}

	$effect(() => {
		if (signedOut) openAuth();
	});

	$effect(() => {
		const current = ctx.user;
		if (!current || seededFor === current.id) return;
		seededFor = current.id;
		firstName = current.firstName ?? '';
		lastName = current.lastName ?? '';
		const saved = /** @type {Record<string, unknown> | undefined} */ (
			current.unsafeMetadata?.notifications
		);
		prefs = {
			booking: saved?.booking !== false,
			tasks: saved?.tasks !== false,
			messages: saved?.messages !== false
		};
	});

	$effect(() => {
		const id = ctx.auth.userId;
		if (!id || verifyRequestedFor === id) return;
		verifyRequestedFor = id;
		loadVerification();
	});

	async function loadVerification() {
		verifyPhase = 'loading';
		verifyError = '';
		try {
			const { status, verified } = await getVerificationStatus();
			if (verified || status === 'completed') verifyPhase = 'verified';
			else if (status === 'pending' || status === 'needs_review') verifyPhase = 'review';
			else if (status === 'stale') verifyPhase = 'stale';
			else if (status === 'failed' || status === 'declined' || status === 'expired')
				verifyPhase = 'failed';
			else verifyPhase = 'none';
		} catch (error) {
			verifyError =
				error instanceof Error ? error.message : 'We could not check your verification.';
			verifyPhase = 'error';
		}
	}

	function idChangeVerified() {
		changeIdOpen = false;
		loadVerification();
	}

	/** @param {Event & { currentTarget: HTMLInputElement }} event */
	async function changePhoto(event) {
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
			photoError = messageFrom(error, 'We could not update your photo. Try again.');
		} finally {
			photoBusy = false;
		}
	}

	/** @param {SubmitEvent} event */
	async function saveProfile(event) {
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
			firstName = user.firstName ?? '';
			lastName = user.lastName ?? '';
			profileSaved = true;
			savedTimer = setTimeout(() => (profileSaved = false), SAVED_NOTICE_MS);
		} catch (error) {
			profileError = messageFrom(error, 'We could not save your name. Try again.');
		} finally {
			saving = false;
		}
	}

	/**
	 * @param {'booking' | 'tasks' | 'messages'} key
	 * @param {boolean} value
	 */
	async function savePreference(key, value) {
		if (!user) return;
		prefsError = '';
		try {
			await user.update({
				unsafeMetadata: { ...user.unsafeMetadata, notifications: { ...prefs, [key]: value } }
			});
		} catch (error) {
			prefs[key] = !value;
			prefsError = messageFrom(error, 'We could not save that. Try again.');
		}
	}

	async function signOut() {
		signingOut = true;
		signOutError = '';
		try {
			await ctx.clerk?.signOut({ redirectUrl: '/' });
		} catch (error) {
			signOutError = messageFrom(error, 'We could not sign you out. Try again.');
			signingOut = false;
		}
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
			await user.delete();
		} catch (error) {
			deleteError = messageFrom(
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

<svelte:head>
	<title>Your account · BetterGuests</title>
</svelte:head>

<div class="page">
	<SiteHeader search={false} />

	<main class="content">
		{#if signedOut}
			<h1 class="serif">Log in to see <em>your account.</em></h1>
			<p class="lead" role="status">You need to be logged in to see your account.</p>
			<Button onclick={() => openAuth()}>Log in or sign up</Button>
		{:else if !ready}
			<div class="skeleton" role="status" aria-label="Loading your account">
				<span class="bone round"></span>
				<span class="bone line wide"></span>
				<span class="bone line"></span>
				<span class="bone slab"></span>
				<span class="bone slab"></span>
			</div>
		{:else if user}
			<section class="head" aria-label="You">
				<button
					type="button"
					class="photo"
					aria-label="Change your photo"
					disabled={photoBusy}
					onclick={() => photoInput?.click()}
				>
					<Avatar name={fullName === 'Your account' ? '' : fullName} src={photoSrc} size="lg" />
					<span class="photo-tag" class:busy={photoBusy}>{photoBusy ? 'Saving…' : 'Change'}</span>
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
				<h1 class="serif name">{fullName}</h1>
				<div class="facts">
					{#if memberSince}<span class="meta">Member since {memberSince}</span>{/if}
					{#if verifyPhase === 'verified'}
						<span class="verified">
							<Stamp size={16} color="var(--bg-verified-ink)" />
							Verified
						</span>
					{/if}
				</div>
			</section>

			{#if photoError}
				<Banner tone="error">{photoError}</Banner>
			{/if}

			<section class="block" aria-labelledby="profile-title">
				<h2 id="profile-title" class="serif">Profile</h2>
				<form class="card form" onsubmit={saveProfile}>
					<TextField label="First name" autocomplete="given-name" required bind:value={firstName} />
					<TextField label="Last name" autocomplete="family-name" bind:value={lastName} />
					{#if profileError}<Banner tone="error">{profileError}</Banner>{/if}
					{#if profileSaved}<Banner tone="success">Your name is saved.</Banner>{/if}
					<Button type="submit" loading={saving} disabled={!dirty}>Save changes</Button>
				</form>

				<div class="card list">
					{#each emails as email, index (email.id)}
						<Row
							divider={index > 0}
							label={email.emailAddress}
							sub={email.id === user.primaryEmailAddressId ? 'Email, primary' : 'Email'}
							value={email.verification?.status === 'verified' ? 'Verified' : 'Not verified'}
							tone={email.verification?.status === 'verified' ? 'green' : 'muted'}
						/>
					{/each}
					{#each phones as phone, index (phone.id)}
						<Row
							divider={emails.length + index > 0}
							label={phone.phoneNumber}
							sub={phone.id === user.primaryPhoneNumberId ? 'Phone, primary' : 'Phone'}
							value={phone.verification?.status === 'verified' ? 'Verified' : 'Not verified'}
							tone={phone.verification?.status === 'verified' ? 'green' : 'muted'}
						/>
					{/each}
					{#if emails.length + phones.length === 0}
						<Row
							divider={false}
							label="No email or phone yet"
							sub="Add one when you sign in again."
						/>
					{/if}
				</div>
				<p class="note">To change your email or phone, contact support.</p>
			</section>

			<Divider />

			<section class="block" aria-labelledby="verify-title">
				<h2 id="verify-title" class="serif">Verification</h2>
				<div class="card pad">
					{#if verifyPhase === 'loading'}
						<p class="body" role="status">Checking your verification.</p>
					{:else if verifyPhase === 'error'}
						<Banner tone="error" title="We could not load this">{verifyError}</Banner>
						<Button variant="secondary" size="md" onclick={loadVerification}>Try again</Button>
					{:else if verifyPhase === 'verified'}
						<p class="status good">
							<Stamp size={20} color="var(--bg-verified-ink)" />
							Verified
						</p>
						<p class="body">You can earn money back on your stays.</p>
						{#if canChangeId}
							<Button variant="secondary" size="md" onclick={() => (changeIdOpen = true)}>
								Change my ID
							</Button>
						{/if}
					{:else if verifyPhase === 'review'}
						<p class="status">In review</p>
						<p class="body">
							We are looking at your ID. This can take a day or so. You do not need to do anything.
						</p>
						{#if canChangeId}
							<Button variant="secondary" size="md" onclick={() => (changeIdOpen = true)}>
								Use a different ID
							</Button>
						{/if}
					{:else if verifyPhase === 'stale'}
						<p class="status">Time to verify again</p>
						<p class="body">
							Your last ID check is more than a year old. Check your ID again to keep booking.
						</p>
						{#if canChangeId}
							<Button size="md" onclick={() => (changeIdOpen = true)}>Verify again</Button>
						{/if}
					{:else if verifyPhase === 'failed'}
						<p class="status bad">We could not check your ID</p>
						<p class="body">Use a clear photo in good light, then try again.</p>
						<Button href={VERIFY_URL} size="md">Try again</Button>
					{:else}
						<p class="status">Not verified</p>
						<p class="body">Verify to earn money back on your stays.</p>
						<Button href={VERIFY_URL} size="md">Verify my ID</Button>
					{/if}
				</div>
			</section>

			<Divider />

			<section class="block" aria-labelledby="notify-title">
				<h2 id="notify-title" class="serif">Notifications</h2>
				<div class="card list">
					{#each NOTIFICATION_ROWS as row, index (row.key)}
						<Toggle
							divider={index > 0}
							label={row.label}
							sub={row.sub}
							bind:checked={prefs[row.key]}
							onchange={(checked) => savePreference(row.key, checked)}
						/>
					{/each}
				</div>
				{#if prefsError}<Banner tone="error">{prefsError}</Banner>{/if}
			</section>

			<Divider />

			<section class="block" aria-labelledby="security-title">
				<h2 id="security-title" class="serif">Security</h2>
				<div class="card list">
					{#each providers as account, index (account.id)}
						<Row
							divider={index > 0}
							label={account.providerTitle()}
							sub={account.accountIdentifier() || 'Connected'}
							value="Connected"
							tone="muted"
						/>
					{/each}
					{#each emails.slice(0, 1) as email, index (email.id)}
						<Row
							divider={providers.length + index > 0}
							label="Email"
							sub={email.emailAddress}
							value={user.passwordEnabled ? 'With password' : 'With a code'}
							tone="muted"
						/>
					{/each}
					{#each phones.slice(0, 1) as phone, index (phone.id)}
						<Row
							divider={providers.length + Math.min(emails.length, 1) + index > 0}
							label="Phone"
							sub={phone.phoneNumber}
							value="With a code"
							tone="muted"
						/>
					{/each}
					{#if !hasSignInMethods}
						<Row
							divider={false}
							label="No sign-in methods found"
							sub="Sign out and back in to refresh."
						/>
					{/if}
				</div>

				{#if signOutError}<Banner tone="error">{signOutError}</Banner>{/if}
				<Button variant="secondary" loading={signingOut} onclick={signOut}>Sign out</Button>

				<div class="card list danger">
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
			</section>
		{/if}
	</main>
</div>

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

<Modal bind:open={deleteOpen} title="Delete account">
	<div class="confirm">
		<p class="body">
			This removes your profile, your sign-in and your saved details. It cannot be undone.
		</p>
		<TextField label="Type delete to confirm" bind:value={deletePhrase} autocomplete="off" />
		{#if deleteError}<Banner tone="error">{deleteError}</Banner>{/if}
		<Button variant="accent" loading={deleting} disabled={!deleteConfirmed} onclick={deleteAccount}>
			Delete my account
		</Button>
		<Button variant="secondary" disabled={deleting} onclick={() => (deleteOpen = false)}>
			Keep my account
		</Button>
	</div>
</Modal>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.page {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-height: 100dvh;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 20px;
		box-sizing: border-box;
		width: 100%;
		max-width: 480px;
		padding: 8px 20px 32px;
	}
	.serif {
		margin: 0;
		font-family: var(--bg-serif);
		font-weight: 400;
		font-optical-sizing: auto;
		letter-spacing: -0.03em;
	}
	em {
		font-style: italic;
		color: var(--bg-accent);
	}
	h1.serif {
		font-size: 36px;
		line-height: 1;
	}
	h2.serif {
		font-size: 24px;
		line-height: 1.1;
	}
	.lead,
	.body {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}

	.head {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding-top: 8px;
		text-align: center;
	}
	.photo {
		position: relative;
		display: flex;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: none;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}
	.photo:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.photo:disabled {
		cursor: default;
	}
	.photo-tag {
		position: absolute;
		right: -10px;
		bottom: 0;
		padding: 6px 12px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font-size: 13px;
		font-weight: 500;
	}
	.photo-tag.busy {
		color: var(--bg-ink-2);
	}
	.file {
		display: none;
	}
	.name {
		overflow-wrap: anywhere;
	}
	.facts {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 8px 14px;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.verified {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px 4px 6px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
		font-size: 13px;
		font-weight: 500;
	}

	.block {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.card {
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.form,
	.pad {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
	}
	.list {
		padding: 4px 16px;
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
	.delete-row:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
		border-radius: var(--bg-radius-chip);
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

	.confirm {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.skeleton {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
		padding-top: 16px;
	}
	.bone {
		display: block;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
	}
	.bone.round {
		width: 96px;
		height: 96px;
		border-radius: var(--bg-radius-pill);
	}
	.bone.line {
		width: 40%;
		height: 16px;
	}
	.bone.line.wide {
		width: 60%;
		height: 32px;
	}
	.bone.slab {
		width: 100%;
		height: 120px;
		border-radius: 22px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.bone {
			animation: pulse 1.4s ease-in-out infinite;
		}
	}
	@keyframes pulse {
		50% {
			opacity: 0.5;
		}
	}
</style>
