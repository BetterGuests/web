import type { Clerk } from '#lib/auth/types.ts';

export function browserClerk(): Clerk | undefined {
	return window.Clerk;
}
