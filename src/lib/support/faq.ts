import { BUNDLE_AMOUNT, MAX_BACK } from '#lib/cashback/constants.ts';
import { CONTACT_SUPPORT } from '#lib/content/contacts.ts';
import type { FaqTopic } from '#lib/support/types.ts';

export const FAQ_TOPICS: readonly FaqTopic[] = [
	{
		id: 'booking',
		title: 'Booking and payment',
		questions: [
			{
				question: 'How do I book a stay?',
				answer:
					'Pick your dates on a stay and send a request. Your host has 12 hours to answer, never past check-in.'
			},
			{
				question: 'What if my host declines or does not answer?',
				answer: 'The request ends and you are not charged.'
			},
			{
				question: 'Do guests pay a service fee?',
				answer: 'No. Guests pay no platform fee.'
			},
			{
				question: 'Is there a cleaning fee?',
				answer:
					'Some hosts charge one. You see it in your price before you book, and you get it back by sending a photo of each chore. Your host keeps the share for a chore with no photo or a photo they reject.'
			},
			{
				question: 'Where do I find my booking?',
				answer: 'Sign in and open Trips.'
			}
		]
	},
	{
		id: 'cancellations',
		title: 'Cancellations and problems',
		questions: [
			{
				question: 'How do I cancel a booking?',
				answer:
					'Open the booking under Trips and choose Cancel booking. You see your refund before you confirm.'
			},
			{
				question: 'How much do I get back if I cancel?',
				answer:
					'You get a full refund within 4 hours of approval, or 5 or more days before check-in. After that you get half back. A cleaning fee is always refunded in full when you cancel. There is no automatic refund after check-in. Entry details show from 48 hours before check-in, so after a last-minute booking you get them once free cancellation has ended.'
			},
			{
				question: 'What if my host cancels?',
				answer: 'You get back everything you paid.'
			},
			{
				question: 'I cannot get in, or the place is not as described. What do I do?',
				answer:
					'Open the booking under Trips and choose Report a problem. You can do this from check-in until 24 hours after. Our team reviews it, and the host payout waits until then.'
			}
		]
	},
	{
		id: 'cashback',
		title: 'Money back',
		questions: [
			{
				question: 'How do I earn money back?',
				answer: `Verified guests can do optional checkout tasks and send a photo of each one. Hosts set the chores and amounts, and each listing shows them. The standard is $${BUNDLE_AMOUNT} for each finished bundle, up to $${MAX_BACK} per stay. It is never more than 25% of what you paid. If you paid a cleaning fee, the chores earn back that fee instead, split evenly between them, with no 25% limit.`
			},
			{
				question: 'When are task photos due?',
				answer:
					'Photos open once you check out (or at the listing’s checkout time) and close 24 hours after checkout. Your trip shows the exact times.'
			},
			{
				question: 'When do I get the money?',
				answer:
					'Your host has 72 hours after checkout to reject a photo, with a reason. After review closes, cash back is refunded to the card you paid with.'
			},
			{
				question: 'Do I have to do the tasks?',
				answer:
					'No. Without a cleaning fee, skipping them costs you nothing. With a cleaning fee, your host keeps the share for each chore you skip.'
			}
		]
	},
	{
		id: 'verification',
		title: 'Verification and account',
		questions: [
			{
				question: 'How does verification work?',
				answer:
					'You send photos of a government ID and a team member reviews them, usually within a day. We ask again after a year.'
			},
			{
				question: 'My verification is stuck in review. What now?',
				answer: `We usually clear it within one business day. If it takes longer, email ${CONTACT_SUPPORT}.`
			},
			{
				question: 'Do hosts see my ID?',
				answer: 'No. Hosts see only a confirmation, never your ID or ID number.'
			},
			{
				question: 'How do I delete my account?',
				answer:
					'Open Settings from your profile menu and choose Delete account. You can delete once your payments are finished. This cannot be undone. If the option is turned off, contact support.'
			}
		]
	},
	{
		id: 'hosting',
		title: 'Hosting',
		questions: [
			{
				question: 'What does hosting cost?',
				answer:
					'We take 8% plus 30¢ from the host payout. On a stay with a cleaning fee, it applies to what you keep after the fee share goes back to your guest.'
			},
			{
				question: 'When am I paid?',
				answer:
					'You are paid after review closes, 72 hours after checkout. Your payout is what the guest paid, minus our fee and any cash back or returned cleaning fee. Set up payouts from your hosting dashboard.'
			},
			{
				question: 'What happens if I cancel a booking?',
				answer:
					'Your guest gets a full refund and the dates stay blocked. Three cancellations in 12 months pause the listing.'
			}
		]
	},
	{
		id: 'safety',
		title: 'Trust and safety',
		questions: [
			{
				question: 'How do I report a listing?',
				answer: `Open the listing, scroll to the bottom and choose Report this listing. You can also email ${CONTACT_SUPPORT}.`
			},
			{
				question: 'How do I report a host or a guest?',
				answer:
					'Choose the flag at the top of your conversation, or the report button on the trip, booking request or host profile. We do not tell them you reported them.'
			},
			{
				question: 'What should I do in an emergency?',
				answer: 'If anyone is in danger, call local emergency services first. Then tell us.'
			}
		]
	}
];

export function searchFaq(topics: readonly FaqTopic[], query: string): readonly FaqTopic[] {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	if (words.length === 0) return topics;
	return topics.flatMap((topic) => {
		const questions = topic.questions.filter(({ question, answer }) => {
			const text = `${topic.title} ${question} ${answer}`.toLowerCase();
			return words.every((word) => text.includes(word));
		});
		return questions.length > 0 ? [{ ...topic, questions }] : [];
	});
}
