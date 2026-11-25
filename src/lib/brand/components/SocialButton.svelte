<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import Button from './Button.svelte';
	import ProviderMark from './ProviderMark.svelte';

	interface Props extends Omit<
		ComponentProps<typeof Button>,
		'variant' | 'leading' | 'trailing' | 'children'
	> {
		provider: 'google' | 'apple' | 'facebook';
		label?: string;
	}

	let { provider, label, fullWidth = true, size = 'lg', ...rest }: Props = $props();

	const NAMES = { google: 'Google', apple: 'Apple', facebook: 'Facebook' } as const;

	const text = $derived(label ?? `Continue with ${NAMES[provider]}`);
</script>

<Button {...rest} variant="secondary" {size} {fullWidth}>
	{#snippet leading()}
		<ProviderMark {provider} size={20} />
	{/snippet}
	{text}
</Button>
