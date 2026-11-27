export interface OverlayAnchor {
	top: number;
	left: number;
}

export const notificationsOverlay: { open: boolean; anchor: OverlayAnchor | null } = $state({
	open: false,
	anchor: null
});

export function openNotifications(anchor: OverlayAnchor | null = null): void {
	notificationsOverlay.anchor = anchor;
	notificationsOverlay.open = true;
}

export function closeNotifications(): void {
	notificationsOverlay.open = false;
}

export function isInsideNotifications(target: EventTarget | null): boolean {
	return target instanceof Element && target.closest(`[data-notifications-panel]`) !== null;
}

function anchorFor(source: EventTarget | null): OverlayAnchor | null {
	if (!(source instanceof Element)) return null;
	const host = source.closest(`[data-notifications-anchor]`);
	if (!host) return null;
	const rect = host.getBoundingClientRect();
	return { top: rect.top, left: rect.left };
}

export function openNotificationsInstead(event: MouseEvent): void {
	if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
		return;
	event.preventDefault();
	openNotifications(anchorFor(event.currentTarget));
}
