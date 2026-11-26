<svelte:head>
	<title>Messages · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="pick">
	<img src="/icons/chat-bubble.webp" alt="" width="160" height="146" draggable="false" />
	<p>Pick a conversation to read it here.</p>
</div>

<style>
	.pick {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		flex: 1;
		padding: 24px;
		color: var(--bg-ink-2);
		text-align: center;
	}
	.pick img {
		width: 160px;
		height: auto;
		user-select: none;
	}
	.pick p {
		margin: 0;
	}
</style>
