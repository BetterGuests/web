<script>
	import Button from './Button.svelte';

	/**
	 * @typedef {'google' | 'apple'} Provider
	 * @typedef {Object} Props
	 * @property {Provider} provider
	 * @property {string} [label]
	 * @property {boolean} [loading]
	 * @property {boolean} [disabled]
	 * @property {boolean} [fullWidth]
	 * @property {string} [href]
	 * @property {'lg' | 'md' | 'sm'} [size]
	 * @property {(event: MouseEvent) => void} [onclick]
	 */

	/** @type {Props & Record<string, unknown>} */
	let { provider, label, fullWidth = true, size = 'lg', ...rest } = $props();

	const text = $derived(label ?? `Continue with ${provider === 'google' ? 'Google' : 'Apple'}`);
</script>

<Button {...rest} variant="secondary" {size} {fullWidth}>
	{#snippet leading()}
		{#if provider === 'google'}
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path
					fill="#4285F4"
					d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
				/>
				<path
					fill="#34A853"
					d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
				/>
				<path
					fill="#FBBC05"
					d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
				/>
				<path
					fill="#EA4335"
					d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
				/>
			</svg>
		{:else}
			<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
				<path
					d="M16.37 12.63c-.03-2.77 2.26-4.1 2.36-4.17-1.29-1.88-3.29-2.14-4-2.17-1.7-.17-3.32 1-4.18 1-.87 0-2.2-.98-3.62-.95-1.86.03-3.58 1.08-4.54 2.75-1.94 3.36-.5 8.33 1.39 11.06.92 1.33 2.02 2.83 3.46 2.78 1.39-.06 1.91-.9 3.59-.9 1.68 0 2.15.9 3.62.87 1.5-.03 2.44-1.36 3.35-2.7 1.06-1.55 1.5-3.05 1.52-3.13-.03-.01-2.92-1.12-2.95-4.44zM13.6 4.5c.76-.93 1.28-2.2 1.14-3.5-1.1.04-2.43.73-3.22 1.65-.7.81-1.32 2.13-1.16 3.38 1.23.1 2.48-.62 3.24-1.53z"
				/>
			</svg>
		{/if}
	{/snippet}
	{text}
</Button>
