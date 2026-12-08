const KEY = 'bg-viewed-stays';
const MAX_REMEMBERED = 200;
const STAY_PATH = /^\/stays\/([^/?#]+)/;

type Reader = Pick<Storage, 'getItem'>;
type Writer = Pick<Storage, 'getItem' | 'setItem'>;

function session(): Storage | undefined {
	try {
		return typeof sessionStorage === 'undefined' ? undefined : sessionStorage;
	} catch {
		return undefined;
	}
}

export function readViewed(storage: Reader | undefined = session()): Set<string> {
	try {
		const parsed: unknown = JSON.parse(storage?.getItem(KEY) ?? '[]');
		return new Set(
			Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
		);
	} catch {
		return new Set();
	}
}

export function rememberViewed(id: string, storage: Writer | undefined = session()): void {
	if (!storage) return;
	const viewed = readViewed(storage);
	viewed.delete(id);
	viewed.add(id);
	try {
		storage.setItem(KEY, JSON.stringify([...viewed].slice(-MAX_REMEMBERED)));
	} catch {
		// Private mode can refuse storage; the pin just stays unmarked.
	}
}

export function stayIdFromHref(href: string): string | null {
	const match = STAY_PATH.exec(href);
	return match?.[1] ? decodeURIComponent(match[1]) : null;
}
