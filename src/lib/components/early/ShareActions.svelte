<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { emailHref, shareLink, textMessageHref } from '#lib/gate/share.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const url = $derived(shareLink(page.url.origin));

	async function copy() {
		try {
			await navigator.clipboard.writeText(url);
			showToast('Link copied. Send it to a friend.', { tone: 'info', check: true });
		} catch {
			showToast(`Copy this link: ${url}`);
		}
	}
</script>

<div class="share">
	<div class="ways">
		<button type="button" class="way" onclick={copy}>
			<span class="art glyph" aria-hidden="true"><Icon name="copy" size={28} /></span>
			Copy link
		</button>
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a class="way" href={textMessageHref(url)}>
			<img class="art" src="/icons/app-messages.png" alt="" width="48" height="48" />
			Text it
		</a>
		<a class="way" href={emailHref(url)}>
			<img class="art" src="/icons/app-mail.png" alt="" width="48" height="48" />
			Email it
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</div>
</div>

<style>
	.share {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-top: 8px;
		width: 100%;
	}
	.ways {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		width: 100%;
		max-width: 400px;
	}
	.way {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		box-sizing: border-box;
		min-height: 108px;
		padding: 16px 8px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink);
		font-family: inherit;
		font-size: 15px;
		font-weight: 600;
		line-height: 1.2;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
	}
	.art {
		width: 48px;
		height: 48px;
	}
	.glyph {
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 12px;
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.way:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.way {
			transition:
				border-color var(--bg-hover-time) var(--bg-hover-ease),
				box-shadow var(--bg-card-time) var(--bg-card-ease),
				translate var(--bg-card-time) var(--bg-card-ease),
				scale var(--bg-hover-time) var(--bg-hover-ease);
		}
		.way:active {
			scale: 0.96;
		}
		.art {
			transition: rotate var(--bg-card-time) var(--bg-card-ease);
		}
		.way:focus-visible .art {
			rotate: -10deg;
		}
		.way:nth-child(even):focus-visible .art {
			rotate: 10deg;
		}
	}
	@media (hover: hover) {
		.way:hover {
			border-color: var(--bg-secondary-border-hover);
			box-shadow: var(--bg-shadow-raised);
			translate: 0 -2px;
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.way:hover .art {
			rotate: -10deg;
		}
		.way:nth-child(even):hover .art {
			rotate: 10deg;
		}
	}
</style>
