import { resolve } from '$app/paths';
import { sectionCounts } from '#lib/notifications/badges.ts';
import type { TripNotification } from '#lib/trips/types.ts';
import { tripsHref, wishlistsHref } from '#lib/stays/wishlistRoutes.ts';

export const NAV = {
	explore: { key: 'explore', label: 'Explore', href: resolve('/'), icon: 'search' },
	trips: { key: 'trips', label: 'Trips', href: tripsHref(), icon: 'cal' },
	messages: { key: 'messages', label: 'Messages', href: resolve('/messages'), icon: 'chat' },
	wishlists: { key: 'wishlists', label: 'Wishlists', href: wishlistsHref(), icon: 'bookmark' },
	profile: { key: 'profile', label: 'Profile', href: resolve('/account'), icon: 'profile' },
	listings: {
		key: 'listings',
		label: 'Your listings',
		href: resolve('/hosting/listings'),
		icon: 'home'
	},
	boost: { key: 'boost', label: 'Boost listings', href: resolve('/hosting/boost'), icon: 'star' },
	siteBookings: {
		key: 'siteBookings',
		label: 'Bookings we sent you',
		href: resolve('/hosting/site-bookings'),
		icon: 'cal'
	},
	payments: {
		key: 'payments',
		label: 'Get paid',
		href: resolve('/hosting/payments'),
		icon: 'card'
	},
	help: { key: 'help', label: 'Help center', href: resolve('/help'), icon: 'help' },
	play: { key: 'play', label: 'Play the game', href: resolve('/play'), icon: 'gamepad' },
	admin: { key: 'admin', label: 'Admin', href: resolve('/admin'), icon: 'shield' }
} as const;

export const NOTIFICATIONS_ITEM = {
	key: 'notifications',
	label: 'Notifications',
	icon: 'bell'
} as const;

export type NavKey = keyof typeof NAV | typeof NOTIFICATIONS_ITEM.key;

export type NavItem = (typeof NAV)[keyof typeof NAV];

export function mainNav(): NavItem[] {
	return [NAV.trips, NAV.messages, NAV.wishlists, NAV.profile];
}

export function tabBarNav(): NavItem[] {
	return [NAV.explore, NAV.wishlists, NAV.trips, NAV.messages, NAV.profile];
}

export function navAlerts(
	notifications: readonly TripNotification[],
	unreadMessages: number,
	unreadNotifications: number
): Partial<Record<NavKey, number>> {
	const sections = sectionCounts(notifications);
	return {
		trips: sections.trips,
		messages: unreadMessages,
		notifications: unreadNotifications
	};
}
