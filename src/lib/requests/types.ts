export interface ErrorMessage {
	readonly title: string;
	readonly body: string;
	readonly canRetry: boolean;
	readonly needsIdCheck?: boolean;
	readonly needsBasics?: boolean;
}
