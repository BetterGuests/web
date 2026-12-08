<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { initTheme, setTheme, theme, type ThemePreference } from '#lib/ui/theme.svelte.ts';

	let { size = 'sm' }: { size?: 'sm' | 'lg' } = $props();

	const THEMES: { value: ThemePreference; label: string; icon: string }[] = [
		{ value: 'light', label: 'Light theme', icon: 'sun' },
		{ value: 'dark', label: 'Dark theme', icon: 'moon' },
		{ value: 'system', label: 'System theme', icon: 'system' }
	];

	$effect(() => {
		initTheme();
	});
</script>

<div class="theme" class:large={size === 'lg'} role="radiogroup" aria-label="Theme">
	{#each THEMES as option (option.value)}
		<button
			type="button"
			role="radio"
			class="theme-btn"
			class:on={theme.preference === option.value}
			aria-checked={theme.preference === option.value}
			aria-label={option.label}
			onclick={() => {
				setTheme(option.value);
			}}
		>
			<Icon name={option.icon} size={size === 'lg' ? 20 : 16} />
		</button>
	{/each}
</div>

<style>
	.theme {
		display: flex;
		gap: 2px;
		padding: 2px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.theme-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink-3);
		cursor: pointer;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.large .theme-btn {
		width: 48px;
		height: 40px;
	}
	.theme-btn.on {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.theme-btn:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.theme-btn:active :global(.icon) {
			transform: scale(0.82);
		}
		.theme-btn.on :global(.icon) {
			animation: theme-pop 0.5s var(--spring-bouncy, ease-out);
		}
	}
	@keyframes theme-pop {
		from {
			transform: scale(0.5) rotate(-40deg);
		}
	}
</style>
