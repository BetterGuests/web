<script lang="ts">
	import { avatarTone } from '../../ui/avatarTone.ts';

	interface Props {
		name?: string;
		src?: string;
		size?: 'sm' | 'md' | 'lg';
		label?: string;
	}

	let { name = '', src, size = 'md', label }: Props = $props();

	let failedSrc = $state('');
	const showPhoto = $derived(!!src && failedSrc !== src);
	const initial = $derived(name.trim().charAt(0).toUpperCase());
</script>

<span
	class="bg-avatar {size}"
	class:photo={showPhoto}
	style:--avatar-tone={avatarTone(name)}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
>
	{#if showPhoto}
		<img {src} alt="" onerror={() => (failedSrc = src ?? '')} />
	{:else}
		{initial}
	{/if}
</span>

<style>
	.bg-avatar {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		box-sizing: border-box;
		width: 56px;
		height: 56px;
		overflow: hidden;
		border-radius: var(--bg-radius-pill);
		background: var(--avatar-tone);
		color: #fff;
		font-family: var(--bg-sans);
		font-weight: 600;
		text-decoration: none;
		font-size: 26px;
		line-height: 1;
		text-align: center;
		user-select: none;
	}
	.sm {
		width: 44px;
		height: 44px;
		font-size: 20px;
	}
	.lg {
		width: 96px;
		height: 96px;
		font-size: 44px;
	}
	.photo {
		background: var(--bg-sunken);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
