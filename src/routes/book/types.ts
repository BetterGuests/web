export interface ErrorMessage {
	readonly title: string;
	readonly body: string;
	readonly canRetry: boolean;
}

export interface CardError {
	readonly code?: string;
	readonly decline_code?: string;
	readonly message?: string;
	readonly type?: string;
}
