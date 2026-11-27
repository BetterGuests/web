import type { ListingForm } from './listingForm.ts';

const FORM_STORAGE_PREFIX = 'bg:new-listing-form';

export const newListingFormKey = (userId: string) => `${FORM_STORAGE_PREFIX}:${userId}`;

export function saveNewListingForm(userId: string, form: ListingForm): void {
	try {
		localStorage.setItem(newListingFormKey(userId), JSON.stringify(form));
	} catch {
		return;
	}
}
