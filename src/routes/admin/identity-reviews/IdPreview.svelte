<script lang="ts">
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
	const current = $derived(ids.find((id) => id.role === 'this'));

	async function load(target: string) {
		phase = 'loading';
		if (demo) {
			ids = demoPreview(target);
			phase = 'ready';
			return;
		}
		try {
			const loaded = await previewIdentityReview(target);
			if (target !== verificationId) return;
			ids = loaded;
			phase = 'ready';
		} catch (error) {
			if (target !== verificationId) return;
			problem = failureOf(error).message || 'Persona did not answer.';
			phase = 'error';
		}
	}

	$effect(() => {
		void load(verificationId);
	});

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

	function sameText(left: string, right: string): boolean {
		return left.trim().toLowerCase() === right.trim().toLowerCase();
	}

	function factsOf(id: ReviewedID) {
		const differs = (pick: (other: ReviewedID) => string) =>
			id.role !== 'this' &&
			current !== undefined &&
			pick(current) !== '' &&
			pick(id) !== '' &&
			!sameText(pick(current), pick(id));
		return [
			{ label: 'Name', value: id.name || '—', differs: differs((other) => other.name) },
			{
				label: 'Born',
				value: id.birthDate ? formatDay(id.birthDate) : '—',
				differs: differs((other) => other.birthDate)
			},
			{ label: 'Type', value: id.idClass ? idClassLabel(id.idClass) : '—', differs: false },
			{
				label: 'Country',
				value: id.countryCode ? countryName(id.countryCode) : '—',
				differs: differs((other) => other.countryCode)
			},
			{ label: 'Expires', value: id.expiresOn ? formatDay(id.expiresOn) : '—', differs: false }
		];
	}

	function extraPhotos(id: ReviewedID): { label: string; url: string }[] {
		return [
			{ label: 'Back', url: id.backPhotoUrl },
			{ label: 'Selfie', url: id.selfiePhotoUrl }
		].filter((photo) => photo.url !== '');
	}
</script>

{#if phase === 'loading'}
	<div class="columns" aria-busy="true" aria-label="Loading ID">
		<div class="column">
			<Skeleton width="30%" height="12px" radius="6px" />
			<Skeleton height="220px" radius="14px" />
			<Skeleton height="120px" radius="14px" />
		</div>
	</div>
{:else if phase === 'error'}
	<div class="state">
		<p class="problem" role="alert">{problem}</p>
		<Button size="sm" variant="ghost" onclick={() => load(verificationId)}>Try again</Button>
	</div>
{:else if ids.length === 0}
	<div class="state"><p class="muted">No ID in Persona.</p></div>
{:else}
	<div class="columns">
		{#each ids as id (id.role)}
			<section class="column" aria-label={roleLabel(id.role)}>
				<h3>{roleLabel(id.role)}</h3>
				{#if !id.available}
					<p class="gone">Deleted in Persona</p>
				{:else}
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					{#if id.frontPhotoUrl}
						<a
							class="photo front"
							href={id.frontPhotoUrl}
							target="_blank"
							rel="noopener noreferrer"
							referrerpolicy="no-referrer"
						>
							<img
								src={id.frontPhotoUrl}
								alt={`${roleLabel(id.role)}, front`}
								referrerpolicy="no-referrer"
							/>
						</a>
					{:else}
						<p class="gone">No photo</p>
					{/if}
					{#if extraPhotos(id).length > 0}
						<div class="extras">
							{#each extraPhotos(id) as photo (photo.label)}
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
							{/each}
						</div>
					{/if}
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
					<div class="diff" role="table" aria-label={`${roleLabel(id.role)} details`}>
						{#each factsOf(id) as fact (fact.label)}
							<div class="diff-row" class:differs={fact.differs} role="row">
								<span class="diff-label" role="rowheader">{fact.label}</span>
								<span class="diff-value" role="cell">{fact.value}</span>
							</div>
						{/each}
					</div>
				{/if}
			</section>
		{/each}
	</div>
{/if}

<style>
	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 0;
		min-height: 100%;
	}
	.column {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
		padding: 18px;
		border-left: 1px solid var(--bg-hairline);
	}
	.column:first-child {
		border-left: 0;
	}
	h3 {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}
	.photo {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		color: var(--bg-ink-3);
		font-size: 12px;
		text-decoration: none;
	}
	.photo img {
		width: 100%;
		border-radius: 12px;
		background: var(--bg-sunken);
		object-fit: contain;
	}
	.front img {
		aspect-ratio: 856 / 540;
	}
	.extras {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}
	.extras img {
		aspect-ratio: 4 / 3;
	}
	.photo:focus-visible {
		outline: 2px solid var(--bg-focus, var(--bg-accent));
		outline-offset: 2px;
		border-radius: 12px;
	}
	.diff {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid var(--bg-hairline);
		border-radius: 14px;
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 13px;
	}
	.diff-row {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr);
		align-items: baseline;
		gap: 8px;
		padding: 8px 12px;
		border-top: 1px solid var(--bg-hairline);
	}
	.diff-row:first-child {
		border-top: 0;
	}
	.diff-row.differs {
		background: color-mix(in srgb, #e8b04a 14%, transparent);
	}
	.diff-row.differs .diff-value {
		color: #e8b04a;
		font-weight: 600;
	}
	.diff-label {
		color: var(--bg-ink-2);
	}
	.diff-value {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.gone {
		display: grid;
		place-items: center;
		margin: 0;
		aspect-ratio: 856 / 540;
		border-radius: 12px;
		background: var(--bg-sunken);
		color: var(--bg-ink-3);
		font-size: 14px;
	}
	.state {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 18px;
	}
	.muted {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.problem {
		margin: 0;
		color: var(--bg-error, #b3261e);
		font-size: 14px;
	}
	@media (max-width: 600px) {
		.column {
			border-left: 0;
			border-top: 1px solid var(--bg-hairline);
		}
		.column:first-child {
			border-top: 0;
		}
	}
</style>
