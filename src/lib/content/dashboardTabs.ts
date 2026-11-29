import { resolve } from '$app/paths';

export interface DashboardTab {
	readonly label: string;
	readonly href: string;
}

export const HOST_TABS: readonly DashboardTab[] = [
	{ label: 'Today', href: resolve('/hosting') },
	{ label: 'Calendar', href: resolve('/hosting/calendar') },
	{ label: 'Listings', href: resolve('/hosting/listings') },
	{ label: 'Messages', href: resolve('/hosting/messages') }
];

export const ADMIN_TABS: readonly DashboardTab[] = [
	{ label: 'Overview', href: resolve('/admin') },
	{ label: 'Homeowners', href: resolve('/admin/property-proofs') },
	{ label: 'ID checks', href: resolve('/admin/identity-reviews') },
	{ label: 'Disputes', href: resolve('/admin/stay-reports') },
	{ label: 'Payouts', href: resolve('/admin/payouts') },
	{ label: 'Safety', href: resolve('/admin/user-reports') },
	{ label: 'Feedback', href: resolve('/admin/feedback') },
	{ label: 'Bans', href: resolve('/admin/bans') },
	{ label: 'Listings', href: resolve('/admin/listings') }
];
