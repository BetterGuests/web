import { IMPORTABLE_PROVIDERS, type PmsProvider } from '../content/pmsProviders.ts';
import { emptyListingForm, type ListingForm } from './listingForm.ts';
import type { PmsOutcome } from './pmsImport.ts';
import type { PmsLink } from './pmsLinks.ts';

export interface LinkedSystem {
	system: PmsProvider;
	link: PmsLink;
}

const lastUsed = (link: PmsLink) => Date.parse(link.lastImportedAt ?? link.connectedAt) || 0;

export function linkedSystems(links: readonly PmsLink[]): LinkedSystem[] {
	return links
		.flatMap((link) => {
			const system = IMPORTABLE_PROVIDERS.find(({ id }) => id === link.provider);
			return system ? [{ system, link }] : [];
		})
		.sort((one, other) => lastUsed(other.link) - lastUsed(one.link));
}

export function isStarted(form: ListingForm): boolean {
	const blank = emptyListingForm();
	return (Object.keys(blank) as (keyof ListingForm)[]).some((key) => form[key] !== blank[key]);
}

export type AfterImport = { listingId: string } | 'listings';

export function afterImport(imported: readonly PmsOutcome[]): AfterImport {
	const [only] = imported;
	return imported.length === 1 && only?.listingId ? { listingId: only.listingId } : 'listings';
}
