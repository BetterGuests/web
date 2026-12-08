const FORM_STORAGE_PREFIX = 'bg:new-listing-form';

export const newListingFormKey = (userId: string) => `${FORM_STORAGE_PREFIX}:${userId}`;
