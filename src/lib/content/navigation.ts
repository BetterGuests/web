import { resolve } from '$app/paths';
import { sectionCounts } from '#lib/notifications/badges.ts';
import type { TripNotification } from '#lib/trips/types.ts';
import { tripsHref, wishlistsHref } from '#lib/stays/wishlistRoutes.ts';

export const NAV = {
	explore: { key: 'explore', label: 'Explore', href: resolve('/'), icon: 'search' },
	trips: { key: 'trips', label: 'Trips', href: tripsHref(), icon: 'cal' },
	messages: { key: 'messages', label: 'Messages', href: resolve('/messages'), icon: 'chat' },
	wishlists: { key: 'wishlists', label: 'Wishlists', href: wishlistsHref(), icon: 'bookmark' },
	hosting: { key: 'hosting', label: 'Hosting', href: resolve('/hosting'), icon: 'house' },
	profile: { key: 'profile', label: 'Profile', href: resolve('/account'), icon: 'profile' },
	notifications: {
		key: 'notifications',
		label: 'Notifications',
		href: resolve('/notifications'),
		icon: 'bell'
	},
	help: { key: 'help', label: 'Help center', href: resolve('/help'), icon: 'help' },
	admin: { key: 'admin', label: 'Admin', href: resolve('/admin'), icon: 'shield' }
} as const;

export type NavKey = keyof typeof NAV;

export type NavItem = (typeof NAV)[NavKey];

export function mainNav(hosting: boolean): NavItem[] {
	return [NAV.trips, NAV.messages, NAV.wishlists, ...(hosting ? [NAV.hosting] : []), NAV.profile];
}

export function tabBarNav(hosting: boolean): NavItem[] {
	return [NAV.explore, ...(hosting ? [NAV.hosting] : []), NAV.trips, NAV.messages, NAV.profile];
}

export function navAlerts(
	notifications: readonly TripNotification[],
	unreadMessages: number,
	unreadNotifications: number
): Partial<Record<NavKey, number>> {
	const sections = sectionCounts(notifications);
	return {
		trips: sections.trips,
		hosting: sections.dashboard,
		messages: unreadMessages,
		notifications: unreadNotifications
	};
}
