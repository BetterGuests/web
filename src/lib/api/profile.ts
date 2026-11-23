import { api, ApiError } from '#lib/api/api.ts';
import { readOptionalString, readString } from '#lib/api/json.ts';

const BANNER_PATH = '/api/v1/profile/banner';
const UPLOAD_FAILED = 'The banner did not upload. Try again.';

export async function fetchBannerUrl(): Promise<string> {
	const raw = await api(BANNER_PATH);
	return readOptionalString(raw, 'url') ?? '';
}

export async function uploadBanner(image: Blob): Promise<string> {
	const slot = await api(`${BANNER_PATH}/upload`, {
		method: 'POST',
		body: { content_type: image.type, size_bytes: image.size }
	});
	let response: Response;
	try {
		response = await fetch(readString(slot, 'upload_url'), {
			method: 'PUT',
			headers: { 'Content-Type': readOptionalString(slot, 'content_type') ?? image.type },
			body: image
		});
	} catch {
		throw new ApiError(0, UPLOAD_FAILED);
	}
	if (!response.ok) throw new ApiError(response.status, UPLOAD_FAILED);
	const saved = await api(BANNER_PATH, {
		method: 'PUT',
		body: { banner_key: readString(slot, 'banner_key') }
	});
	return readOptionalString(saved, 'url') ?? '';
}

export async function removeBanner(): Promise<void> {
	await api(BANNER_PATH, { method: 'DELETE' });
}
