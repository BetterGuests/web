import { stepForPath, type FeedbackStep } from '#lib/feedback/feedback.ts';

export const feedbackOverlay: {
	open: boolean;
	asking: boolean;
	step: FeedbackStep;
	page: string;
} = $state({
	open: false,
	asking: false,
	step: 'general',
	page: '/'
});

function show(pathname: string, asking: boolean): void {
	feedbackOverlay.step = stepForPath(pathname);
	feedbackOverlay.page = pathname;
	feedbackOverlay.asking = asking;
	feedbackOverlay.open = true;
}

export function openFeedback(pathname: string): void {
	show(pathname, false);
}

export function askAboutScreenshot(pathname: string): void {
	if (!feedbackOverlay.open) show(pathname, true);
}
