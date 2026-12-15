<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { trackConversionOnce } from '#lib/analytics/conversions.ts';
	import { failureOf } from '#lib/api/api.ts';
	import { joinWaitlist } from '#lib/api/waitlist.ts';
	import { normalizeEmail } from '#lib/auth/contact.ts';
	import { Button, TextField } from '#lib/brand/index.ts';
	import Logo from '#lib/components/Logo.svelte';

	const INVALID_EMAIL = 'Enter a valid email address.';
	const BAD_REQUEST = 400;

	let email = $state('');
	let problem = $state('');
	let sending = $state(false);
	let joined = $state('');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (sending) return;
		const address = normalizeEmail(email);
		if (!address) {
			problem = INVALID_EMAIL;
			return;
		}
		problem = '';
		sending = true;
		try {
			await joinWaitlist(address, page.data.visitor?.country ?? '');
			joined = address;
			trackConversionOnce('waitlist_joined');
		} catch (error) {
			problem =
				failureOf(error).status === BAD_REQUEST
					? INVALID_EMAIL
					: 'We couldn’t add you to the waitlist. Check your connection, then try again.';
		} finally {
			sending = false;
		}
	}
</script>

<svelte:head>
	<title>Join the waitlist · Better Guests</title>
</svelte:head>

<main class="waitlist">
	<Logo />

	<section class="card">
		<img
			class="art"
			src="/icons/leather-suitcase.png"
			alt=""
			width="160"
			height="160"
			draggable="false"
		/>
		{#if joined}
			<div role="status">
				<h1>You’re on the list</h1>
				<p class="message">We’ll email {joined} at launch.</p>
			</div>
			<Button variant="primary" size="lg" href={resolve('/play')}>Play while you wait</Button>
		{:else}
			<h1>Better Guests is US only for now</h1>
			<form novalidate onsubmit={submit}>
				<TextField
					label="Email"
					type="email"
					name="email"
					autocomplete="email"
					maxlength={254}
					bind:value={email}
					error={problem}
					required
				/>
				<Button type="submit" variant="primary" size="lg" loading={sending} fullWidth>
					Join the waitlist
				</Button>
			</form>
		{/if}
	</section>

	<nav class="legal" aria-label="Legal">
		<a href={resolve('/[slug]', { slug: 'privacy' })}>Privacy</a>
		<a href={resolve('/[slug]', { slug: 'terms' })}>Terms</a>
	</nav>
</main>

<style>
	:global(body:has(.waitlist)) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.waitlist {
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
		margin: 16px 0 12px;
		font-size: clamp(32px, 6vw, 44px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.1;
		text-wrap: balance;
	}
	.message {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
		margin-top: 32px;
		text-align: left;
	}
	.legal {
		display: flex;
		gap: 24px;
		font-size: 14px;
	}
	.legal a {
		color: var(--bg-ink-2);
	}
	@media (max-width: 720px) {
		.waitlist {
			padding-bottom: calc(24px + env(safe-area-inset-bottom));
		}
		.card {
			justify-content: flex-start;
			padding: 16px 0 192px;
		}
		.art {
			width: 120px;
			height: 120px;
		}
		form {
			margin-top: 24px;
		}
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
