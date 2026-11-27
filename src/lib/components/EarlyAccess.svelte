<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk';
	import { joinWaitlist } from '#lib/api/waitlist.ts';
	import { readAgeGate } from '#lib/auth/age.ts';
	import { launchEmailOf, launchMessage } from '#lib/auth/launchList.ts';
	import { needsName } from '#lib/auth/onboarding.ts';
	import type { DateParts } from '#lib/auth/types.ts';
	import { Button, TextField } from '#lib/brand/index.ts';
	import AgeGate from '#lib/components/AgeGate.svelte';
	import AuthFlow from '#lib/components/AuthFlow.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import NameStep from '#lib/components/NameStep.svelte';
	import { rememberPendingDob, submitPendingAge, toIsoDate } from '#lib/content/ageConfirmation.ts';

	let { wrongPassword = false }: { wrongPassword?: boolean } = $props();

	const ctx = useClerkContext();

	let stage = $state<'intro' | 'gate' | 'blocked' | 'signUp'>('intro');
	// svelte-ignore state_referenced_locally
	let unlocking = $state(wrongPassword);
	let password = $state('');
	let nameSaved = $state(false);

	const signedIn = $derived(Boolean(ctx.auth.userId));
	const askName = $derived(signedIn && !nameSaved && needsName(ctx.user));
	const launchEmail = $derived(signedIn ? launchEmailOf(ctx.user) : null);
	let listedEmail = '';

	$effect(() => {
		if (!launchEmail || launchEmail === listedEmail) return;
		listedEmail = launchEmail;
		joinWaitlist(launchEmail, page.data.visitor?.country ?? '').catch(() => {
			listedEmail = '';
		});
	});

	function start() {
		const saved = readAgeGate();
		stage = saved === 'adult' ? 'signUp' : saved === 'minor' ? 'blocked' : 'gate';
	}

	$effect(() => {
		if (signedIn) void submitPendingAge();
	});

	async function signOut() {
		await ctx.clerk?.signOut({ redirectUrl: resolve('/early-access') });
	}
</script>

<svelte:head>
	<title>Early access · Better Guests</title>
	<meta
		name="description"
		content="Better Guests is almost ready. Create your account and we’ll invite you."
	/>
</svelte:head>

{#if !signedIn && (stage === 'gate' || stage === 'blocked')}
	<AgeGate
		blocked={stage === 'blocked'}
		onpass={(parts: DateParts) => {
			rememberPendingDob(toIsoDate(parts));
			stage = 'signUp';
		}}
	/>
{:else}
	<main class="early">
		<Logo />

		<section class="card">
			{#if askName}
				<h1>What’s your name?</h1>
				<div class="panel">
					<NameStep user={ctx.user} onsaved={() => (nameSaved = true)} />
				</div>
			{:else if signedIn}
				<img class="art" src="/icons/key-tag.png" alt="" width="160" height="160" />
				<div role="status">
					<h1>You’re on the list</h1>
					<p class="message">{launchMessage(launchEmail)}</p>
				</div>
				<Button variant="ghost" size="md" onclick={signOut}>Log out</Button>
			{:else if stage === 'signUp'}
				<h1>Log in or sign up</h1>
				<div class="panel">
					<AuthFlow />
				</div>
			{:else}
				<img class="art" src="/icons/leather-suitcase.png" alt="" width="160" height="160" />
				<h1>Better guests get <em>rewarded</em></h1>
				<p class="message">
					Every guest verified, every host vetted. We’re almost ready. Create your account and we’ll
					invite you.
				</p>
				<div class="panel">
					<Button fullWidth size="lg" onclick={start}>Create your account</Button>
				</div>
			{/if}

			{#if unlocking}
				<form class="panel unlock" method="POST" action={resolve('/early-access')}>
					<TextField
						label="Password"
						type="password"
						name="password"
						autocomplete="current-password"
						bind:value={password}
						error={wrongPassword ? 'That password is not right.' : ''}
						required
					/>
					<Button type="submit" variant="secondary" fullWidth>Enter the site</Button>
				</form>
			{:else}
				<Button variant="ghost" size="md" onclick={() => (unlocking = true)}>
					Have a password?
				</Button>
			{/if}
		</section>

		<nav class="legal" aria-label="Legal">
			<a href={resolve('/[slug]', { slug: 'privacy' })}>Privacy</a>
			<a href={resolve('/[slug]', { slug: 'terms' })}>Terms</a>
		</nav>
	</main>
{/if}

<style>
	:global(body:has(.early)) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.early {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		min-height: 100dvh;
		padding: 24px 16px calc(96px + env(safe-area-inset-bottom));
	}
	.card {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		width: 100%;
		max-width: 420px;
		padding: 32px 0;
		text-align: center;
	}
	.art {
		width: 160px;
		height: 160px;
		object-fit: contain;
		mix-blend-mode: multiply;
		user-select: none;
	}
	h1 {
		margin: 0 0 4px;
		font-size: clamp(32px, 6vw, 44px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.1;
		text-wrap: balance;
	}
	h1 em {
		color: var(--bg-accent);
		font-style: italic;
	}
	.message {
		margin: 8px 0 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.panel {
		width: 100%;
		margin-top: 8px;
		text-align: left;
	}
	.unlock {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.legal {
		display: flex;
		gap: 24px;
		font-size: 14px;
	}
	.legal a {
		color: var(--bg-ink-2);
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .art {
			mix-blend-mode: normal;
		}
	}
	:global(:root[data-theme='dark']) .art {
		mix-blend-mode: normal;
	}
</style>
