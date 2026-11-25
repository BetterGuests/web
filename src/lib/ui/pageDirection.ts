export type PageDirection = 'forward' | 'back';

export interface PageMove {
	from: string;
	to: string;
	delta?: number;
}

const HOME = '/';
const TAB_ORDER = [HOME, '/trips', '/messages', '/account'];

export function pageDirection({ from, to, delta }: PageMove): PageDirection {
	if (delta) return delta < 0 ? 'back' : 'forward';
	const fromTab = TAB_ORDER.indexOf(from);
	const toTab = TAB_ORDER.indexOf(to);
	if (fromTab >= 0 && toTab >= 0) return toTab < fromTab ? 'back' : 'forward';
	if (to === HOME || from.startsWith(`${to}/`)) return 'back';
	return 'forward';
}
