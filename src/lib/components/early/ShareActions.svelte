<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/brand/index.ts';
	import {
		SHARE_TEXT,
		SHARE_TITLE,
		emailHref,
		shareLink,
		textMessageHref
	} from '#lib/gate/share.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	let { primary = true }: { primary?: boolean } = $props();

	const url = $derived(shareLink(page.url.origin));

	async function copy() {
		try {
			await navigator.clipboard.writeText(url);
			showToast('Link copied. Send it to a friend.', { tone: 'info', check: true });
		} catch {
			showToast(`Copy this link: ${url}`);
		}
	}

	async function share() {
		if (!('share' in navigator)) {
			await copy();
			return;
		}
		try {
			await navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url });
		} catch (error) {
			if (!(error instanceof DOMException && error.name === 'AbortError')) await copy();
		}
	}
</script>

<div class="share">
	<Button variant={primary ? 'accent' : 'secondary'} size="lg" onclick={share}>
		Share with a friend
	</Button>
	<div class="ways">
		<button type="button" class="way" onclick={copy}>Copy link</button>
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a class="way" href={textMessageHref(url)}>Text it</a>
		<a class="way" href={emailHref(url)}>Email it</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</div>
</div>

<style>
	.share {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
	}
	.ways {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 4px;
	}
	.way {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		padding: 0 14px;
		border-radius: var(--bg-radius-pill);
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font-family: inherit;
		font-size: 14px;
		cursor: pointer;
		font-weight: 500;
		text-decoration: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.way:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.way:hover {
			background: var(--bg-sunken);
		}
	}
</style>
