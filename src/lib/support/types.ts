export interface FaqEntry {
	readonly question: string;
	readonly answer: string;
}

export interface FaqTopic {
	readonly id: string;
	readonly title: string;
	readonly questions: readonly FaqEntry[];
}

export interface LiveChatConfig {
	readonly propertyId: string;
	readonly widgetId: string;
}

export interface TawkApi {
	onLoad?: () => void;
	maximize?: () => void;
}
