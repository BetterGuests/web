import { isSignedIn } from '#lib/api/api.ts';
import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';

export async function signedInToReport(): Promise<boolean> {
	return (await isSignedIn()) || (await requestSignIn());
}
