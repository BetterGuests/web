import { readString } from '#lib/api/json.ts';

export const PAYMENT_RETURN_KEY = 'bg.payment-return';

export function storedClientSecret(
	storage: Pick<Storage, 'getItem'>,
	pathname: string
): string | null {
	try {
		const saved: unknown = JSON.parse(storage.getItem(PAYMENT_RETURN_KEY) ?? 'null');
		return readString(saved, 'path') === pathname ? readString(saved, 'secret') : null;
	} catch {
		return null;
	}
}
