<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { openConversation } from '#lib/api/messages.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	let { bookingId, guestName }: { bookingId: string; guestName: string } = $props();

	let opening = $state(false);

	async function message() {
		if (opening) return;
		opening = true;
		try {
			const conversation = await openConversation({ bookingId });
			await goto(
				resolve('/hosting/messages/[conversationId]', { conversationId: conversation.id })
			);
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			opening = false;
		}
	}
</script>

<button
	type="button"
	class="chat"
	aria-label="Message {guestName}"
	aria-busy={opening}
	onclick={message}
>
	{#if opening}
		<span class="typing" aria-hidden="true"><i></i><i></i><i></i></span>
	{:else}
		<span class="bubble"><Icon name="chat" size={18} /></span>
	{/if}
</button>

<style>
	.chat {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: var(--chat-size, 34px);
		height: var(--chat-size, 34px);
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--chat-shadow, none);
		color: var(--bg-ink);
		cursor: pointer;
		pointer-events: auto;
	}
	.chat:active {
		scale: 0.9;
	}
	.chat:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.bubble {
		display: grid;
	}
	.typing {
		display: flex;
		gap: 3px;
	}
	.typing i {
		width: 5px;
		height: 5px;
		border-radius: var(--bg-radius-pill);
		background: currentColor;
	}
	@media (prefers-reduced-motion: no-preference) {
		.chat {
			transition: scale var(--bg-hover-time) var(--bg-hover-ease);
		}
		.chat:hover .bubble,
		.chat:focus-visible .bubble {
			animation: boop 520ms var(--bg-card-ease);
		}
		.typing i {
			animation: hop 900ms ease-in-out infinite;
		}
		.typing i:nth-child(2) {
			animation-delay: 120ms;
		}
		.typing i:nth-child(3) {
			animation-delay: 240ms;
		}
	}
	@keyframes boop {
		30% {
			rotate: -14deg;
			scale: 1.18 0.9;
		}
		55% {
			rotate: 9deg;
			scale: 0.94 1.08;
		}
		78% {
			rotate: -3deg;
		}
	}
	@keyframes hop {
		30% {
			translate: 0 -4px;
		}
		60% {
			translate: 0 0;
		}
	}
</style>
