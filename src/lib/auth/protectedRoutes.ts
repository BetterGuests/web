export interface SignInPrompt {
	title: string;
	message: string;
	image: string;
}

const PROTECTED_ROUTES: (SignInPrompt & { prefix: string })[] = [
	{
		prefix: '/trips',
		title: 'Sign in to view your trips',
		message: 'Your dates, door codes and hosts live here.',
		image: '/icons/leather-suitcase.png'
	},
	{
		prefix: '/book',
		title: 'Sign in to see your booking',
		message: 'Your booking and payment details are private to you.',
		image: '/icons/leather-suitcase.png'
	},
	{
		prefix: '/reviews',
		title: 'Sign in to see your reviews',
		message: 'Reviews are written by people who stayed or hosted.',
		image: '/icons/guests.png'
	},
	{
		prefix: '/notifications',
		title: 'Sign in to see your updates',
		message: 'Booking, check-in and review news lives here.',
		image: '/icons/guests.png'
	},
	{
		prefix: '/hosting',
		title: 'Sign in to manage your hosting',
		message: 'Requests, reservations and listings live here.',
		image: '/icons/guests.png'
	},
	{
		prefix: '/verify',
		title: 'Sign in to verify your ID',
		message: 'Your ID check is saved to your account.',
		image: '/icons/guests.png'
	},
	{
		prefix: '/confirm-age',
		title: 'Sign in to confirm your age',
		message: 'We save your age check to your account.',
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
