import { mount, type ComponentProps } from 'svelte';
import SiteBar from '#lib/components/SiteBar.svelte';

export type SiteBarProps = ComponentProps<typeof SiteBar>;

const KEYS = [
	'search',
	'placement',
	'hidden',
	'tucked',
	'searchHidden',
	'hideOnMobile',
	'overlay',
	'clearOver',
	'statusTint',
	'back',
	'backHome',
	'contained',
	'detailed',
	'below',
	'belowHidden',
	'raised',
	'mobileQuery',
	'onsearch',
	'onclear',
	'onfilters',
	'filterCount',
	'center',
	'condense',
	'gate'
] as const satisfies readonly (keyof SiteBarProps)[];

let current = $state.raw<SiteBarProps>({});
let contexts: Map<unknown, unknown> | undefined;
let element: HTMLElement | undefined;

export function provideSiteBarContext(all: Map<unknown, unknown>): void {
	contexts = all;
}

export function setSiteBarProps(next: SiteBarProps): void {
	current = next;
}

export function siteBarReady(): boolean {
	return element !== undefined;
}

export function siteBarElement(): HTMLElement {
	if (element) return element;
	const target = document.createElement('div');
	target.style.display = 'contents';
	const props = {} as SiteBarProps;
	for (const key of KEYS) {
		Object.defineProperty(props, key, { enumerable: true, get: () => current[key] });
	}
	mount(SiteBar, { target, props, context: contexts as Map<unknown, unknown> });
	element = target;
	return target;
}
