import { sendMessage, uploadChatPhoto } from '#lib/api/messages.ts';
import { createSendQueue } from './sendQueue.ts';
import { retryDelay } from './thread.ts';

function waitForRetry(attempt: number): Promise<void> {
	return new Promise((done) => {
		const finish = () => {
			clearTimeout(timer);
			window.removeEventListener('online', finish);
			done();
		};
		const timer = navigator.onLine ? setTimeout(finish, retryDelay(attempt)) : undefined;
		window.addEventListener('online', finish);
	});
}

export const outbox = createSendQueue({
	upload: uploadChatPhoto,
	send: sendMessage,
	wait: waitForRetry
});
