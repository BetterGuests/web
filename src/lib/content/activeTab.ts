export interface DashboardTab {
	readonly label: string;
	readonly href: string;
	readonly sections?: readonly DashboardTab[];
}

export function activeTab(
	tabs: readonly DashboardTab[],
	pathname: string
): DashboardTab | undefined {
	return tabs.find(
		(tab) => tab.href === pathname || tab.sections?.some((section) => section.href === pathname)
	);
}
