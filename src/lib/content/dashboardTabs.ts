import { resolve } from '$app/paths';
import type { DashboardTab } from './activeTab.ts';

export type { DashboardTab };

const ADMIN_SECTIONS: readonly DashboardTab[] = [
	{ label: 'Reports', href: resolve('/admin/user-reports') },
	{ label: 'Listings', href: resolve('/admin/listings') },
	{ label: 'Photos', href: resolve('/admin/listing-photos') },
	{ label: 'Fee disputes', href: resolve('/admin/site-bookings') },
	{ label: 'Bans', href: resolve('/admin/bans') },
	{ label: 'Feedback', href: resolve('/admin/feedback') }
];

export const ADMIN_TABS: readonly DashboardTab[] = [
	{ label: 'Overview', href: resolve('/admin') },
	{ label: 'Users', href: resolve('/admin/users') },
	{ label: 'Manage', href: resolve('/admin/user-reports'), sections: ADMIN_SECTIONS }
];
