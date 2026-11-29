<script lang="ts">
	import { Banner, Button, OtpInput, TextField } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import { CODE_LENGTH } from '#lib/auth/auth.ts';
	import { normalizeEmail } from '#lib/auth/contact.ts';
	import { clerkMessage } from '#lib/auth/errors.ts';
	import {
		confirmAddEmail,
		isAlreadyLinked,
		sendAddEmailCode,
		startAddEmail
	} from '#lib/auth/linkMethods.ts';
	import type { ClerkUser, EmailResource } from '#lib/auth/types.ts';

	type Step = 'enter' | 'code';
	type Busy = '' | 'send' | 'verify' | 'resend';

	interface Props {
		open?: boolean;
		user: ClerkUser | null | undefined;
		ondone?: () => void;
	}

	let { open = $bindable(false), user, ondone }: Props = $props();

	let step = $state<Step>('enter');
	let value = $state('');
	let code = $state('');
	let attempt = $state(0);
	let fieldError = $state('');
	let problem = $state('');
	let busy = $state<Busy>('');
	let sentTo = $state('');
	let resource = $state<EmailResource | null>(null);

	let openings = 0;

	$effect(() => {
		if (!open) return;
		openings += 1;
		step = 'enter';
		value = '';
		code = '';
		fieldError = '';
		problem = '';
		busy = '';
		sentTo = '';
		resource = null;
	});

	async function send(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !user) return;
		problem = '';
		const identifier = normalizeEmail(value);
		if (!identifier) {
			fieldError = 'Enter an email like name@example.com.';
			return;
		}
		fieldError = '';
		busy = 'send';
		const opening = openings;
		try {
			if (isAlreadyLinked(user, identifier)) {
				await user.reload();
				if (opening !== openings) return;
				open = false;
				ondone?.();
				return;
			}
			const started = await startAddEmail(user, identifier);
			if (opening !== openings) return;
			resource = started;
			sentTo = identifier;
			code = '';
			attempt += 1;
			step = 'code';
		} catch (error) {
			if (opening !== openings) return;
			problem = clerkMessage(error, 'We could not send a code. Try again in a moment.');
		} finally {
			if (opening === openings) busy = '';
		}
	}

	async function verify(entered: string) {
		if (busy || !resource || !user) return;
		problem = '';
		busy = 'verify';
		const opening = openings;
		try {
			await confirmAddEmail(resource, entered);
			await user.reload();
			if (opening !== openings) return;
			open = false;
			ondone?.();
		} catch (error) {
			if (opening !== openings) return;
			problem = clerkMessage(error, 'That code is not right. Check it and try again.');
			code = '';
			attempt += 1;
		} finally {
			if (opening === openings) busy = '';
		}
	}

	async function resend() {
		if (busy || !resource) return;
		problem = '';
		busy = 'resend';
		const opening = openings;
		try {
			await sendAddEmailCode(resource);
			if (opening !== openings) return;
			code = '';
			attempt += 1;
		} catch (error) {
			if (opening !== openings) return;
			problem = clerkMessage(error, 'We could not send a new code. Try again in a moment.');
		} finally {
			if (opening === openings) busy = '';
		}
	}

	function changeIdentifier() {
		step = 'enter';
		code = '';
		problem = '';
	}
</script>

<Modal bind:open title="Add an email" narrow>
	{#if step === 'enter'}
		<form
			class="stack"
			onsubmit={(event) => {
				void send(event);
			}}
			novalidate
		>
			<p class="lead">
				Add another email so you can sign in with either one. We will send you a code to confirm it.
			</p>
			{#if problem}<Banner tone="error">{problem}</Banner>{/if}
			<TextField
				label="Email"
				type="email"
				inputmode="email"
				autocomplete="email"
				autocapitalize="off"
				spellcheck="false"
				name="email"
				error={fieldError}
				disabled={busy !== ''}
				bind:value
			/>
			<Button type="submit" fullWidth loading={busy === 'send'} disabled={!value.trim()}>
				Send code
			</Button>
		</form>
	{:else}
		<div class="stack">
			<p class="lead">We sent a code to <strong>{sentTo}</strong>.</p>
			{#if problem}<Banner tone="error">{problem}</Banner>{/if}
			{#key attempt}
				<OtpInput
					autofocus
					length={CODE_LENGTH}
					label="Verification code"
					disabled={busy !== ''}
					bind:value={code}
					onComplete={(entered: string) => {
						void verify(entered);
					}}
				/>
			{/key}
			{#if busy === 'verify'}<p class="lead status" role="status">Checking your code…</p>{/if}
			<div class="actions">
				<Button
					variant="ghost"
					size="md"
					loading={busy === 'resend'}
					disabled={busy !== '' && busy !== 'resend'}
					onclick={() => {
						void resend();
					}}
				>
					Send a new code
				</Button>
				<Button variant="ghost" size="md" disabled={busy !== ''} onclick={changeIdentifier}>
					Use a different email
				</Button>
			</div>
		</div>
	{/if}
</Modal>

<style>
	.stack {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.lead {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.lead strong {
		color: var(--bg-ink);
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.status {
		text-align: center;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		align-items: center;
		justify-content: space-between;
	}
</style>
