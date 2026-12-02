export interface SignInPrompt {
	title: string;
	message?: string;
	image: string;
}

const PROTECTED_ROUTES: (SignInPrompt & { prefix: string })[] = [
	{
		prefix: '/trips',
		title: 'Sign in to view your trips',
		image: '/icons/leather-suitcase.png'
	},
	{
		prefix: '/book',
		title: 'Sign in to see your booking',
		image: '/icons/leather-suitcase.png'
	},
	{
		prefix: '/reviews',
		title: 'Sign in to see your reviews',
		image: '/icons/guests.png'
	},
	{
		prefix: '/notifications',
		title: 'Sign in to see your updates',
		image: '/icons/guests.png'
	},
	{
		prefix: '/hosting',
		title: 'Sign in to manage your hosting',
		image: '/icons/guests.png'
	},
	{
		prefix: '/verify',
		title: 'Sign in to verify your ID',
		image: '/icons/guests.png'
	},
	{
		prefix: '/confirm-age',
		title: 'Sign in to confirm your age',
		image: '/icons/guests.png'
	},
	{
		prefix: '/admin',
		title: 'Sign in to continue',
		message: 'This page is only for the Better Guests team.',
		image: '/icons/guests.png'
	}
];

const MEMBERS_ONLY_PREFIXES = ['/account', '/messages', '/saved'];

function isUnder(pathname: string, prefix: string): boolean {
	return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function signInPromptFor(pathname: string): SignInPrompt | null {
	return PROTECTED_ROUTES.find(({ prefix }) => isUnder(pathname, prefix)) ?? null;
}

export function isMembersOnly(pathname: string): boolean {
	return MEMBERS_ONLY_PREFIXES.some((prefix) => isUnder(pathname, prefix));
}
