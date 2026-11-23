<script>
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { Avatar, Button } from '#lib/brand/index.js';
	import { openAuth } from '#lib/authOverlay.svelte.js';
	import MoreMenu from '#lib/MoreMenu.svelte';
	import Logo from '#lib/Logo.svelte';
	import Icon from '#lib/Icon.svelte';

	/** @type {{search?: boolean, hideOnMobile?: boolean}} */
	let { search = true, hideOnMobile = false } = $props();

	const ctx = useClerkContext();
	const signedIn = $derived(Boolean(ctx.auth.userId));
	const fullName = $derived(ctx.user?.fullName?.trim() ?? '');
	const photoSrc = $derived(ctx.user?.hasImage ? ctx.user.imageUrl : undefined);

	function goBack() {
		if (window.history.length > 1) window.history.back();
		else window.location.assign(resolve('/'));
	}
</script>

<header class="bar" class:hide-mobile={hideOnMobile}>
	<button class="round back" type="button" aria-label="Back" onclick={goBack}>
		<Icon name="back" size={22} />
	</button>
	<Logo hideOnMobile />
	{#if search}
		<a class="mini-search" href={resolve(/** @type {'/'} */ ('/search'))} aria-label="Search stays">
			<span class="inline">
				<span class="strong">Anywhere</span>
				<span class="rule"></span>
				<span class="strong">Anytime</span>
				<span class="rule"></span>
				<span class="muted">Add guests</span>
			</span>
			<span class="stacked">
				<span class="strong">Anywhere</span>
				<span class="muted">Anytime · Add guests</span>
			</span>
			<span class="dot"><Icon name="search" size={16} /></span>
		</a>
	{/if}
	<span class="signin">
		{#if signedIn}
			<a class="avatar-link" href={resolve('/account')} aria-label="Account">
				<Avatar name={fullName} src={photoSrc} size="sm" />
			</a>
		{:else}
			<Button variant="secondary" size="md" onclick={() => openAuth()}>Sign in</Button>
		{/if}
		<MoreMenu />
	</span>
	{#if search}
		<a class="round filters" href={resolve(/** @type {'/'} */ ('/search'))} aria-label="Filters">
			<Icon name="sliders" size={22} />
		</a>
	{/if}
</header>

<style>
	.bar {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		box-sizing: border-box;
		width: 100%;
		max-width: 1360px;
		padding: 18px;
	}
	.signin {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.avatar-link {
		display: flex;
		border-radius: var(--bg-radius-pill);
	}
	.avatar-link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.mini-search {
		display: flex;
		align-items: center;
		gap: 16px;
		height: 52px;
		padding: 0 6px 0 22px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font-size: 14px;
		text-decoration: none;
		user-select: none;
		white-space: nowrap;
	}
	.inline {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.stacked {
		display: none;
	}
	.strong {
		font-weight: 500;
	}
	.muted {
		color: var(--bg-ink-3);
	}
	.rule {
		width: 1px;
		height: 22px;
		background: var(--bg-hairline);
	}
	.dot {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.round {
		display: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
		user-select: none;
	}
	.round {
		transition: background-color var(--motion-fast) var(--ease-out);
	}
	@media (hover: hover) {
		.round:hover {
			background: var(--bg-sunken);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.mini-search,
		.round {
			transition:
				scale var(--motion-fast) var(--ease-out),
				background-color var(--motion-fast) var(--ease-out);
		}
		.mini-search:active,
		.round:active {
			scale: var(--motion-press-scale);
			transition-duration: var(--motion-press);
		}
	}
	.round:focus-visible,
	.mini-search:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}

	@media (max-width: 720px) {
		.bar.hide-mobile {
			display: none;
		}
		.bar {
			flex-wrap: nowrap;
			gap: 8px;
			padding: 12px 12px 8px;
		}
		.signin,
		.inline,
		.dot {
			display: none;
		}
		.round {
			display: flex;
			flex: 0 0 auto;
		}
		.mini-search {
			flex: 1 1 auto;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 0;
			height: 56px;
			min-width: 0;
			padding: 0 20px;
			border: 1px solid var(--bg-secondary-border);
			box-shadow: var(--shadow-3, var(--bg-shadow-raised));
			text-align: center;
		}
		.stacked {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 2px;
			min-width: 0;
			max-width: 100%;
		}
		.stacked span {
			overflow: hidden;
			max-width: 100%;
			text-overflow: ellipsis;
		}
		.stacked .strong {
			font-size: 15px;
		}
		.stacked .muted {
			font-size: 13px;
		}
	}
</style>
