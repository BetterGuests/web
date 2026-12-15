/** Returns the URL only when it is an http(s) link, so a server value can never become a javascript: or data: link. */
export function webLink(url: string | null | undefined): string | undefined {
	if (!url) return undefined;
	try {
		const { protocol } = new URL(url);
		return protocol === 'https:' || protocol === 'http:' ? url : undefined;
	} catch {
		return undefined;
	}
}
