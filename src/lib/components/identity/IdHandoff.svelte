<script lang="ts">
	import { Button, CheckMark } from '#lib/brand/index.ts';
	import SandQr from '#lib/components/SandQr.svelte';
	import type { Device } from '#lib/identity/device.ts';
	import { desktopStep, type DesktopStep } from '#lib/identity/flow.ts';
	import type { IdSession } from '#lib/identity/types.ts';

	interface Props {
		session: IdSession;
		device: Device;
		link: string;
		expired: boolean;
		renewing: boolean;
		onrenew: () => void;
		onhere: () => void;
	}

	let { session, device, link, expired, renewing, onrenew, onhere }: Props = $props();

	const STEP_COPY: Record<DesktopStep, string> = {
		waiting: 'Waiting for your other device…',
		connected: 'Connected. Take the photos on your other device.',
		capturing: 'Taking photos…',
		processing: 'Checking your document…',
		review: 'Sent for review.',
		verified: 'Done.',
		unsuccessful: 'Not accepted.',
		expired: 'This check has ended.'
	};
	const THIS_DEVICE: Record<Device, string> = {
		desktop: 'computer',
		tablet: 'tablet',
		phone: 'phone'
	};

	let copied = $state(false);

	const step = $derived(desktopStep(session));
	const away = $derived(step !== 'waiting');
	const here = $derived(THIS_DEVICE[device]);
	const other = $derived(device === 'desktop' ? 'phone' : 'other device');
	const canShare = $derived(device !== 'desktop' && 'share' in navigator);

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(link);
			copied = true;
		} catch {
			copied = false;
		}
	}

	async function shareLink() {
		try {
			await navigator.share({ url: link });
		} catch {
			await copyLink();
		}
	}
</script>

<div class="handoff">
	<div class="guide">
		<h1>{device === 'desktop' ? 'Continue on your phone' : 'Continue on another device'}</h1>
		{#if away}
			<p>Keep this page open. It updates by itself.</p>
		{:else}
			<ol>
				<li>On your {other}, sign in to BetterGuest with this account.</li>
				<li>Open its camera and scan the code.</li>
				<li>Take the photos there. This page updates by itself.</li>
			</ol>
		{/if}
		<p class="status" role="status" aria-live="polite">{STEP_COPY[step]}</p>
		<div class="options">
			{#if !away && !expired}
				{#if canShare}
					<Button variant="secondary" size="md" onclick={shareLink}>Share link</Button>
				{/if}
				<Button variant="secondary" size="md" onclick={copyLink}>
					{copied ? 'Copied' : 'Copy link'}
				</Button>
			{/if}
			<Button variant="ghost" size="md" onclick={onhere}>Use this {here} instead</Button>
		</div>
		{#if !away && !expired}
			<p class="small">The code and link work once and expire in 10 minutes.</p>
		{/if}
	</div>

	<div class="code">
		{#if away}
			<CheckMark checked size={64} />
			<p>Connected</p>
		{:else if expired}
			<p>This code has expired.</p>
			<Button variant="primary" onclick={onrenew} loading={renewing}>Get a new code</Button>
		{:else}
			<SandQr {link} />
		{/if}
	</div>
</div>

<style>
	.handoff {
		display: grid;
		gap: 24px;
	}
	.guide {
		display: grid;
		gap: 12px;
		align-content: start;
	}
	h1,
	p {
		margin: 0;
	}
	ol {
		display: grid;
		gap: 8px;
		margin: 0;
		padding-left: 20px;
	}
	.status {
		font-weight: 600;
	}
	.options {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.small {
		color: var(--bg-ink-2);
		font-size: 0.875rem;
	}
	.code {
		display: grid;
		order: -1;
		gap: 12px;
		place-content: center;
		justify-items: center;
		width: min(320px, 100%);
		min-height: 300px;
		margin-inline: auto;
	}
	.code > :global(.qr) {
		width: min(280px, 80vw);
	}
	@media (min-width: 720px) {
		.handoff {
			grid-template-columns: minmax(0, 1fr) 320px;
			align-items: center;
			gap: 48px;
		}
		.code {
			order: 0;
		}
	}
</style>
