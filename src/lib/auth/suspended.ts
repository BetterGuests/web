const FORBIDDEN = 403;
const BANNED_CODE = 'account_banned';

export function isSuspendedRefusal(status: number, code: string): boolean {
	return status === FORBIDDEN && code === BANNED_CODE;
}
