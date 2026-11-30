import { resolve } from '$app/paths';
import type { DashboardTab } from './activeTab.ts';

export type { DashboardTab };

export const HOST_TABS: readonly DashboardTab[] = [
	{ label: 'Today', href: resolve('/hosting') },
	{ label: 'Listings', href: resolve('/hosting/listings') },
	{ label: 'Messages', href: resolve('/hosting/messages') },
	{ label: 'Payouts', href: resolve('/hosting/payouts') }
];

const ADMIN_SECTIONS: readonly DashboardTab[] = [
	{ label: 'Reports', href: resolve('/admin/user-reports') },
	{ label: 'Listings', href: resolve('/admin/listings') },
	{ label: 'Bans', href: resolve('/admin/bans') },
	{ label: 'Feedback', href: resolve('/admin/feedback') }
];

export const ADMIN_TABS: readonly DashboardTab[] = [
	{ label: 'Overview', href: resolve('/admin') },
	{ label: 'Manage', href: resolve('/admin/user-reports'), sections: ADMIN_SECTIONS },
	{ label: 'Payouts', href: resolve('/admin/payouts') }
];
