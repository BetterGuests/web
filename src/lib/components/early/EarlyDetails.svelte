<script lang="ts">
	const steps = [
		{
			art: '/icons/leather-suitcase.png',
			title: 'Join the list.',
			detail: 'Create your account. It saves your spot.'
		},
		{
			art: '/icons/chat-bubble.webp',
			title: 'Bring a friend.',
			detail: 'Send them the link. Trips are better with people you know.'
		},
		{
			art: '/icons/key-tag.png',
			title: 'Get your invite.',
			detail: 'We email you when Better Guests launches.'
		}
	];

	const questions = [
		{
			question: 'What is Better Guests?',
			answer:
				'A place to book stays with guest ID verification built in, where leaving a home in good shape earns you cash back.'
		},
		{
			question: 'When can I book?',
			answer: 'We are almost ready. Create your account and we will email you when we launch.'
		},
		{
			question: 'Do I have to do the checkout jobs?',
			answer:
				'No. They are optional. You pay the normal price, and skipping them costs you nothing.'
		},
		{
			question: 'Will a host see my ID?',
			answer: 'No. Hosts see a confirmation. Never your ID, your selfie or your address.'
		},
		{
			question: 'Where will it be available?',
			answer: 'We are starting in the United States.'
		}
	];
</script>

<section id="how" class="block" aria-labelledby="how-title">
	<h2 id="how-title">Get in early</h2>
	<ol class="steps">
		{#each steps as step, index (step.title)}
			<li>
				<span class="number">0{index + 1}</span>
				<img src={step.art} alt="" width="104" height="104" loading="lazy" />
				<p><strong>{step.title}</strong> {step.detail}</p>
			</li>
		{/each}
	</ol>
</section>

<section id="faq" class="block faq" aria-labelledby="faq-title">
	<h2 id="faq-title">Questions</h2>
	<div class="list">
		{#each questions as item (item.question)}
			<details name="early-faq">
				<summary>{item.question}</summary>
				<p>{item.answer}</p>
			</details>
		{/each}
	</div>
</section>

<style>
	.block {
		display: flex;
		flex-direction: column;
		gap: 32px;
		scroll-margin-top: 96px;
	}
	h2 {
		margin: 0;
		font-size: clamp(30px, 4.4vw, 48px);
		font-weight: 500;
		letter-spacing: -0.05em;
		line-height: 1.08;
		text-align: center;
	}
	.steps {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.steps li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		padding: 24px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		text-align: center;
	}
	.number {
		align-self: flex-start;
		color: var(--bg-ink-3);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	img {
		width: 104px;
		height: 104px;
		object-fit: contain;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	strong {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: 100%;
		max-width: 720px;
		margin-inline: auto;
	}
	details {
		border: 1px solid var(--bg-hairline);
		border-radius: 20px;
		background: var(--bg-card);
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 56px;
		padding: 0 20px;
		border-radius: 20px;
		font-weight: 500;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary::after {
		content: '+';
		color: var(--bg-ink-3);
		font-size: 22px;
		font-weight: 400;
	}
	details[open] summary::after {
		content: '−';
	}
	summary:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	details p {
		padding: 0 20px 20px;
	}
	@media (max-width: 900px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
