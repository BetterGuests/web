import { CONTACT_SUPPORT } from '#lib/content/contacts.ts';
import type { FaqTopic } from '#lib/support/types.ts';

export const FAQ_TOPICS: readonly FaqTopic[] = [
	{
		id: 'booking',
		title: 'Booking',
		questions: [
			{
				question: 'How do I book a stay?',
				answer:
					'Pick your dates on a stay and send a request. Your host has 12 hours to answer, never past check-in. You pay only if they accept.'
			},
			{
				question: 'What if my host declines or does not answer?',
				answer: 'The request ends and your dates are free again.'
			},
			{
				question: 'Do guests pay a service fee?',
				answer: 'No. Guests pay no platform fee.'
			},
			{
				question: 'How do I pay?',
				answer:
					'The request page tells you before you send. If it says Stripe holds your card, you are charged only if the host accepts. If the host says no or does not answer in time, you are not charged. If it does not say that, you pay the host directly after they confirm.'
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
					'Open the booking under Trips and choose Cancel booking. Confirmed bookings are non-refundable.'
			},
			{
				question: 'What if my host cancels?',
				answer: 'Your booking is cancelled. Pick other dates or another stay.'
			},
			{
				question: 'I cannot get in, or the place is not as described. What do I do?',
				answer:
					'Open the booking under Trips and choose Report a problem. You can do this from check-in until 24 hours after. Our team reviews it.'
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
					'Open Settings from your profile menu and choose Delete account. This cannot be undone. If the option is turned off, contact support.'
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
					'Listing is free. You pay 10% of the stay price on each confirmed booking, not counting the cleaning fee. If the guest paid on Better Guests, it comes out of that payment. If not, we bill you.'
			},
			{
				question: 'What happens if I cancel a booking?',
				answer:
					'Your guest is told right away and the dates stay blocked. Three cancellations in 12 months pause the listing.'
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
