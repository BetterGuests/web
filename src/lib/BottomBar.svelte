<script>
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '#lib/Icon.svelte';
	import MoreMenu from '#lib/MoreMenu.svelte';

	const LINE_HEIGHT = 20;
	const HIDDEN_PREFIXES = [
		'/stays/',
		'/book',
		'/sign-in',
		'/sign-up',
		'/verify',
		'/design',
		'/map'
	];

	const tabs = [
		{ key: 'explore', label: 'Explore', href: '/', icon: 'search' },
		{ key: 'saved', label: 'Saved', href: '/saved', icon: 'heart' },
		{ key: 'trips', label: 'Trips', href: '/trips', icon: 'cal' },
		{ key: 'inbox', label: 'Inbox', href: '/messages', icon: 'chat' }
	];
	const MORE_INDEX = tabs.length;

	let moreOpen = $state(false);

	const path = $derived(page.url.pathname);
	const activeIndex = $derived(moreOpen ? MORE_INDEX : tabs.findIndex((tab) => isActive(tab.href)));
	const hidden = $derived(HIDDEN_PREFIXES.some((prefix) => path.startsWith(prefix)));

	/** @param {string} href */
	function isActive(href) {
		if (href === '/')
			return path === '/' || path.startsWith('/stays') || path.startsWith('/search');
		return path.startsWith(href);
	}
</script>

{#if !hidden}
	<div class="dock">
		<nav class="bottom-bar" aria-label="Main" style:--index={Math.max(activeIndex, 0)}>
			<span class="pill" class:hidden={activeIndex < 0} aria-hidden="true"></span>
			{#each tabs as tab (tab.key)}
				{@const active = !moreOpen && isActive(tab.href)}
				<a
					class="tab"
					class:active
					href={resolve(/** @type {'/'} */ (tab.href))}
					aria-current={active ? 'page' : undefined}
				>
					<Icon name={tab.icon} size={LINE_HEIGHT} />
					<span class="label">{tab.label}</span>
				</a>
			{/each}
			<button
				class="tab"
				class:active={moreOpen}
				type="button"
				aria-haspopup="menu"
				aria-expanded={moreOpen}
				onclick={() => (moreOpen = !moreOpen)}
			>
				<Icon name="menu" size={LINE_HEIGHT} />
				<span class="label">More</span>
			</button>
		</nav>
	</div>
	<MoreMenu variant="sheet" bind:open={moreOpen} />
{/if}

<style>
	.dock {
		display: none;
	}

	@media (max-width: 720px) {
		.dock {
			position: fixed;
			right: 0;
			bottom: 0;
			left: 0;
			z-index: 40;
			display: flex;
			justify-content: center;
			padding: 0 12px calc(12px + env(safe-area-inset-bottom));
			pointer-events: none;
		}
		:global(body:has(.dock)) {
			padding-bottom: calc(96px + env(safe-area-inset-bottom));
		}
	}

	.bottom-bar {
		position: relative;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		box-sizing: border-box;
		width: min(100%, 372px);
		padding: 6px;
		border: 1px solid var(--bg-glass-edge);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		backdrop-filter: blur(22px) saturate(1.5);
		-webkit-backdrop-filter: blur(22px) saturate(1.5);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.4),
			var(--shadow-4, var(--bg-shadow-floating));
		pointer-events: auto;
	}
	.pill {
		position: absolute;
		top: 6px;
		bottom: 6px;
		left: 6px;
		width: calc((100% - 12px) / 5);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		transform: translateX(calc(var(--index) * 100%));
		transition:
			transform var(--motion-slow) var(--ease-out),
			opacity var(--motion-fast) var(--ease-out);
	}
	.pill.hidden {
		opacity: 0;
	}
	.tab {
		border: 0;
		background: transparent;
		font: inherit;
		cursor: pointer;
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		box-sizing: border-box;
		height: 56px;
		padding: 0 4px;
		border-radius: var(--bg-radius-pill);
		color: var(--bg-ink);
		text-decoration: none;
		user-select: none;
		white-space: nowrap;
		transition:
			color var(--motion-base) var(--ease-out),
			background-color var(--motion-fast) var(--ease-out);
	}
	.tab.active {
		color: var(--bg-on-primary);
	}
	@media (prefers-reduced-motion: reduce) {
		.pill {
			transition: opacity var(--motion-quick) linear;
		}
	}
	.label {
		overflow: hidden;
		max-width: 100%;
		font-family: var(--bg-sans);
		font-size: 14px;
		font-weight: 500;
		line-height: 20px;
		text-overflow: ellipsis;
	}
	.tab:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.tab:not(.active):hover {
			background: var(--bg-hairline);
		}
	}
</style>
