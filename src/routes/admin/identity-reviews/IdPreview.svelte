<script lang="ts">
	import { onMount } from 'svelte';
	import { demoPreview } from '#lib/admin/demo.ts';
	import { failureOf } from '#lib/api/api.ts';
	import {
		idClassLabel,
		previewIdentityReview,
		roleLabel,
		type ReviewedID
	} from '#lib/api/identityReviews.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';

	interface Props {
		verificationId: string;
		demo: boolean;
	}

	let { verificationId, demo }: Props = $props();

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let ids = $state<ReviewedID[]>([]);
	let problem = $state('');

	const countries = new Intl.DisplayNames(undefined, { type: 'region' });

	async function load() {
		phase = 'loading';
		if (demo) {
			ids = demoPreview(verificationId);
			phase = 'ready';
			return;
		}
		try {
			ids = await previewIdentityReview(verificationId);
			phase = 'ready';
		} catch (error) {
			problem = failureOf(error).message || 'We could not load this ID from Persona.';
			phase = 'error';
		}
	}

	function countryName(code: string): string {
		try {
			return countries.of(code) ?? code;
		} catch {
			return code;
		}
	}

	function formatDay(value: string): string {
		const day = new Date(`${value}T00:00:00`);
		return Number.isNaN(day.getTime())
			? value
			: day.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
	}

	function photosOf(id: ReviewedID): { label: string; url: string }[] {
		return [
			{ label: 'Front', url: id.frontPhotoUrl },
			{ label: 'Back', url: id.backPhotoUrl },
			{ label: 'Selfie', url: id.selfiePhotoUrl }
		].filter((photo) => photo.url !== '');
	}

	onMount(() => {
		void load();
	});
</script>

<div class="preview">
	{#if phase === 'loading'}
		<div class="loading" aria-busy="true" aria-label="Loading ID photos">
			<Skeleton width="40%" height="14px" radius="6px" />
			<div class="photos" aria-hidden="true">
				<Skeleton height="96px" radius="10px" />
				<Skeleton height="96px" radius="10px" />
				<Skeleton height="96px" radius="10px" />
			</div>
		</div>
	{:else if phase === 'error'}
		<p class="problem" role="alert">{problem}</p>
		<Button size="sm" variant="ghost" onclick={load}>Try again</Button>
	{:else if ids.length === 0}
		<p class="muted">Persona has nothing to show for this check.</p>
	{:else}
		{#each ids as id (id.role)}
			<section class="id" aria-label={roleLabel(id.role)}>
				<h3>{roleLabel(id.role)}</h3>
				{#if !id.available}
					<p class="muted">Persona no longer has this ID. It may have been deleted on schedule.</p>
				{:else}
					{#if photosOf(id).length > 0}
						<div class="photos">
							{#each photosOf(id) as photo (photo.label)}
								<!-- eslint-disable svelte/no-navigation-without-resolve -->
								<a
									class="photo"
									href={photo.url}
									target="_blank"
									rel="noopener noreferrer"
									referrerpolicy="no-referrer"
								>
									<img
										src={photo.url}
										alt={`${roleLabel(id.role)}, ${photo.label.toLowerCase()}`}
										loading="lazy"
										referrerpolicy="no-referrer"
									/>
									<span>{photo.label}</span>
								</a>
								<!-- eslint-enable svelte/no-navigation-without-resolve -->
							{/each}
						</div>
					{:else}
						<p class="muted">No photos came back for this ID.</p>
					{/if}
					<dl>
						<dt>Name</dt>
						<dd>{id.name || 'Not read from the ID'}</dd>
						{#if id.birthDate}<dt>Born</dt>
							<dd>{formatDay(id.birthDate)}</dd>{/if}
						{#if id.idClass}<dt>Type</dt>
							<dd>{idClassLabel(id.idClass)}</dd>{/if}
						{#if id.countryCode}<dt>Country</dt>
							<dd>{countryName(id.countryCode)}</dd>{/if}
						{#if id.expiresOn}<dt>Expires</dt>
							<dd>{formatDay(id.expiresOn)}</dd>{/if}
					</dl>
				{/if}
			</section>
		{/each}
		<p class="hint">Photo links expire after a few hours. Reload the page for new ones.</p>
	{/if}
</div>

<style>
	.preview {
		display: flex;
		flex-direction: column;
		gap: 14px;
		margin-top: 10px;
		padding-top: 14px;
		border-top: 1px solid var(--bg-line, rgba(255, 255, 255, 0.08));
	}
	.loading {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.id {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	h3 {
		margin: 0;
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.02em;
		color: var(--bg-ink-2);
		text-transform: uppercase;
	}
	.photos {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	.photo {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		color: var(--bg-ink-2);
		font-size: 12px;
		text-decoration: none;
	}
	.photo img {
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: contain;
		border-radius: 10px;
		background: var(--bg-state-fill, rgba(255, 255, 255, 0.04));
		transition: transform 160ms ease;
	}
	.photo:hover img,
	.photo:focus-visible img {
		transform: scale(1.02);
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 12px;
		margin: 0;
		font-size: 14px;
	}
	dt {
		color: var(--bg-ink-2);
	}
	dd {
		margin: 0;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.muted,
	.hint {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.hint {
		font-size: 12px;
	}
	.problem {
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
	@media (prefers-reduced-motion: reduce) {
		.photo img {
			transition: none;
		}
	}
</style>
