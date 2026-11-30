<script lang="ts">
	import CloseButton from './CloseButton.svelte';
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';

	interface Props {
		title?: string;
		heading?: boolean;
		backHref?: string;
		close?: boolean;
		actionLabel?: string;
		actionHref?: string;
		onaction?: () => void;
		children?: Snippet;
	}

	let {
		title = '',
		heading = false,
		backHref,
		close = false,
		actionLabel,
		actionHref,
		onaction,
		children
	}: Props = $props();
</script>

<header class="bg-top-bar">
	{#if backHref && close}
		<CloseButton href={resolve(backHref)} />
	{:else if backHref}
		<a class="round" href={resolve(backHref)} aria-label="Back">
			<svg
				width="18"
				height="18"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.7"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg
			>
		</a>
	{/if}
	{#if children}
		<div class="middle">{@render children()}</div>
		<span class="balance" aria-hidden="true"></span>
	{:else}
		<svelte:element this={heading ? 'h1' : 'span'} class="title" class:heading>
			{title}
		</svelte:element>
	{/if}
	{#if actionLabel}
		{#if actionHref}
			<a class="action" href={resolve(actionHref)}>{actionLabel}</a>
		{:else if onaction}
			<button type="button" class="action" onclick={onaction}>{actionLabel}</button>
		{:else}
			<span class="action static">{actionLabel}</span>
		{/if}
	{/if}
</header>

<style>
	.bg-top-bar {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		min-height: 64px;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	.round {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		color: inherit;
		transition: box-shadow var(--bg-hover-time) var(--bg-hover-ease);
	}
	.round:hover {
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
	}
	.round:focus-visible,
	.action:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.middle {
		flex: 1 1 auto;
		min-width: 0;
	}
	.balance {
		flex: 0 0 44px;
	}
	.title {
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		line-height: 44px;
		font-family: var(--bg-sans);
		font-size: 24px;
		font-optical-sizing: auto;
		font-weight: 500;
		letter-spacing: -0.06em;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title.heading {
		overflow: visible;
		margin: 0;
		padding: 7px 0;
		font-size: clamp(24px, 3vw, 32px);
		line-height: 30px;
		white-space: normal;
	}
	.action {
		display: inline-flex;
		align-items: center;
		height: 44px;
		padding: 0 4px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		text-decoration: none;
		cursor: pointer;
		white-space: nowrap;
	}
	.action.static {
		cursor: default;
	}
</style>
