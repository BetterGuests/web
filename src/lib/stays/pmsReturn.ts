import { readString } from '../api/json.ts';

export const PMS_RETURN_KEY = 'bg.pms-return';

export interface PmsReturn {
	code: string;
	state: string;
}

type ReturnStorage = Pick<Storage, 'getItem' | 'removeItem'>;

export function takePmsReturn(storage: ReturnStorage, path: string): PmsReturn | null {
	try {
		const saved: unknown = JSON.parse(storage.getItem(PMS_RETURN_KEY) ?? 'null');
		if (readString(saved, 'path') !== path) return null;
		storage.removeItem(PMS_RETURN_KEY);
		const found = { code: readString(saved, 'code'), state: readString(saved, 'state') };
		return found.code && found.state ? found : null;
	} catch {
		return null;
	}
}
