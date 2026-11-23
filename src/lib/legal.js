export const CONTACT_PRIVACY = 'privacy@better-guests.com';
export const CONTACT_LEGAL = 'legal@better-guests.com';
export const CONTACT_DMCA = 'dmca@better-guests.com';
export const CONTACT_ACCESS = 'accessibility@better-guests.com';
export const CONTACT_SUPPORT = 'support@better-guests.com';
export const UPDATED = 'November 22, 2026';

/**
 * @typedef {Object} Section
 * @property {string} heading
 * @property {string[]} [body]
 * @property {string[]} [list]
 */

/**
 * @typedef {Object} LegalPage
 * @property {string} title
 * @property {string} lead
 * @property {boolean} [legal]
 * @property {Section[]} sections
 */

/** @type {Record<string, LegalPage>} */
export const pages = {
	privacy: {
		title: 'Privacy policy',
		lead: 'What we collect, why we collect it, who sees it, and the choices you have.',
		legal: true,
		sections: [
			{
				heading: 'What we collect',
				list: [
					'Account details: name, email address, date of birth and profile photo, handled through our sign in provider.',
					'Booking details: stays you view, save, request and book, dates, guest counts and messages with hosts.',
					'Payment details: handled by Stripe. We keep a payment reference and the last four digits of a card, never the full card number.',
					'Identity verification: results from our verification provider. See the identity verification notice for biometric data.',
					'Device and usage data: pages visited and errors, collected only with your consent for analytics.'
				]
			},
			{
				heading: 'How we use it',
				list: [
					'To run bookings, payments and hosting.',
					'To verify guests and hosts so every stay is trusted.',
					'To keep the service safe, prevent fraud and enforce our terms.',
					'To send service messages about your trips and account.',
					'To send marketing only if you opted in. You can opt out at any time.'
				]
			},
			{
				heading: 'Who we share it with',
				body: [
					'We share only what is needed with hosts, payment processors, our identity verification provider, our hosting and email providers, and authorities when the law requires it. We do not sell your personal information.'
				]
			},
			{
				heading: 'How we protect it',
				body: [
					'Data is encrypted in transit and at rest. Access is limited by role, and database rows are protected so people only see their own data. We keep personal data only as long as needed and delete it when you close your account, except where the law requires us to keep records.'
				]
			},
			{
				heading: 'Your rights',
				body: [
					'Depending on where you live, you can access, correct, delete or export your data, object to or limit certain uses, and withdraw consent. Residents of California, the EU and the UK have specific rights under the CCPA, GDPR and UK GDPR. Email the address below and we respond within 30 days.'
				]
			},
			{
				heading: 'Children',
				body: [
					'Better Guests is for people 18 and older. We do not knowingly collect data from anyone under 18 and delete it if we learn we have.'
				]
			},
			{
				heading: 'Breaches and changes',
				body: [
					'If a breach affects your personal data we will notify you and the required authorities within the time the law sets. We post changes to this policy here and update the date above.'
				]
			},
			{ heading: 'Contact', body: [`Privacy requests: ${CONTACT_PRIVACY}`] }
		]
	},
	terms: {
		title: 'Terms of service',
		lead: 'The rules for using Better Guests as a guest or a host.',
		legal: true,
		sections: [
			{
				heading: 'Who can use Better Guests',
				body: [
					'You must be at least 18, able to form a binding contract, and give accurate information. One person, one account. You are responsible for activity on your account.'
				]
			},
			{
				heading: 'Verification',
				body: [
					'Guests and hosts are verified before booking or hosting. Verification is required, may be repeated, and can be refused or removed if information is false or unsafe.'
				]
			},
			{
				heading: 'Bookings and payments',
				list: [
					'A booking is confirmed when payment is confirmed by our payment processor.',
					'Prices shown include any fees and are calculated by us, not in your browser.',
					'Cancellation and refund terms are shown on each listing before you book.',
					'Credits, promo codes and cashback are single use and have no cash value unless stated.'
				]
			},
			{
				heading: 'Hosts',
				body: [
					'Hosts must describe their place honestly, keep photos current, hold any permits the law requires, and honor confirmed bookings. Hosts own their listing content and give us a license to display it.'
				]
			},
			{
				heading: 'Content you post',
				body: [
					'You own your photos, reviews and messages and give us a license to show them on the service. Do not post anything illegal, misleading, hateful or that infringes someone else’s rights. We remove content that breaks these rules.'
				]
			},
			{
				heading: 'Not allowed',
				list: [
					'Scraping, probing or attacking the service.',
					'Taking bookings or payments off the platform to avoid fees.',
					'Discrimination against guests or hosts.',
					'Using the service for anything unlawful.'
				]
			},
			{
				heading: 'Liability',
				body: [
					'Stays are provided by independent hosts. To the fullest extent the law allows, our liability is limited to the amount you paid for the booking in question. Nothing here limits rights you cannot waive by law.'
				]
			},
			{
				heading: 'Disputes and changes',
				body: [
					'These terms are governed by the laws of the State of Arizona. We may update them and will post the new date. Continued use means you accept the update.'
				]
			},
			{ heading: 'Contact', body: [`Legal questions: ${CONTACT_LEGAL}`] }
		]
	},
	cookies: {
		title: 'Cookie policy',
		lead: 'The cookies and similar tools we use, and how to control them.',
		legal: true,
		sections: [
			{
				heading: 'Essential cookies',
				body: [
					'Always on. They keep you signed in, protect forms against forgery and remember your consent choice. The service does not work without them.'
				]
			},
			{
				heading: 'Analytics and advertising',
				body: [
					'Off until you accept. If you accept, we may load analytics and advertising tags such as the Meta Pixel. If you decline, they never load. Non essential cookies default to off.'
				]
			},
			{
				heading: 'Your choices',
				list: [
					'Change your choice any time from the cookie settings link in the footer.',
					'Clear cookies in your browser settings.',
					'Use a browser or extension that sends a global privacy signal. We honor it.'
				]
			}
		]
	},
	dmca: {
		title: 'Copyright and DMCA',
		lead: 'How to report content that infringes your copyright.',
		legal: true,
		sections: [
			{
				heading: 'Report infringement',
				body: [
					'If you believe a photo, review or other content on Better Guests infringes your copyright, send a notice to our designated agent with:'
				],
				list: [
					'Your name, address, phone and email.',
					'A description of the copyrighted work.',
					'The exact web address of the content you want removed.',
					'A statement that you have a good faith belief the use is not authorized.',
					'A statement, under penalty of perjury, that the notice is accurate and you are the owner or authorized to act for the owner.',
					'Your physical or electronic signature.'
				]
			},
			{
				heading: 'Counter notice',
				body: [
					'If your content was removed by mistake, you may send a counter notice with your contact details, the removed content and where it appeared, and a statement under penalty of perjury that you believe it was removed in error. We restore it within 10 to 14 business days unless the claimant files suit.'
				]
			},
			{
				heading: 'Repeat infringers',
				body: ['We close the accounts of people who repeatedly infringe copyright.']
			},
			{ heading: 'Designated agent', body: [`Better Guests DMCA agent: ${CONTACT_DMCA}`] }
		]
	},
	accessibility: {
		title: 'Accessibility statement',
		lead: 'Better Guests is built to be usable by everyone.',
		legal: true,
		sections: [
			{
				heading: 'Our standard',
				body: [
					'We build to WCAG 2.2 level AA. Every image has alt text, every control works with a keyboard, text meets contrast ratios, forms have labels, and motion respects your reduced motion setting.'
				]
			},
			{
				heading: 'Known gaps',
				body: [
					'Some interactive pieces, such as the map and the photo viewer, are still being improved. We test with screen readers and keyboards and fix issues in order of impact.'
				]
			},
			{
				heading: 'Tell us',
				body: [
					`If something blocks you, email ${CONTACT_ACCESS} with the page and what happened. We reply within 2 business days and offer another way to complete your booking.`
				]
			}
		]
	},
	'identity-verification': {
		title: 'Identity verification notice',
		lead: 'What happens when you verify, including biometric data, and how we get your consent.',
		legal: true,
		sections: [
			{
				heading: 'What we collect',
				body: [
					'To verify you, our identity provider may scan a government ID and take a selfie to compare your face with your ID photo. This can create a face geometry template, which is biometric data.'
				]
			},
			{
				heading: 'Consent',
				body: [
					'We ask for your written consent on screen before any scan starts. If you do not consent, you can still browse, and we offer another way to verify where possible.'
				]
			},
			{
				heading: 'Why and how long',
				list: [
					'Purpose: to confirm you are who you say you are and keep guests and hosts safe.',
					'We keep the pass or fail result and a provider reference.',
					'Biometric templates and ID images are deleted within 30 days of verification, or sooner when you ask, and never kept longer than 3 years.',
					'We never sell, rent or trade biometric data.'
				]
			},
			{
				heading: 'Who sees it',
				body: [
					'Only our verification provider processes the scan. Hosts see only a confirmation such as “ID matched”, never your ID or face data.'
				]
			},
			{ heading: 'Contact', body: [`Questions or deletion requests: ${CONTACT_PRIVACY}`] }
		]
	},
	'email-preferences': {
		title: 'Email preferences and unsubscribe',
		lead: 'You decide which emails you get.',
		legal: true,
		sections: [
			{
				heading: 'Marketing email',
				body: [
					'We send marketing only to people who opted in. Every marketing email has a one click unsubscribe link that needs no login, and we honor it within 10 days, usually immediately.'
				]
			},
			{
				heading: 'Service email',
				body: [
					'Booking confirmations, receipts, security alerts and messages from hosts are service emails. We send them while you have an account because they are part of the service.'
				]
			},
			{
				heading: 'Unsubscribe now',
				body: [
					`Use the link at the bottom of any marketing email, or email ${CONTACT_PRIVACY} from the address you want removed and we will do it for you.`
				]
			}
		]
	},
	trust: {
		title: 'Trust and safety',
		lead: 'How we keep guests and hosts safe.',
		sections: [
			{
				heading: 'Verified guests and hosts',
				body: [
					'Every guest verifies their identity once. Every host is vetted before their first listing goes live. Hosts see a confirmation, not your documents.'
				]
			},
			{
				heading: 'Safe payments',
				body: [
					'Payments run through Stripe. We confirm payment before a booking is confirmed and never store full card numbers.'
				]
			},
			{
				heading: 'Reporting',
				body: [
					`Use “Report this listing” on any stay, or email ${CONTACT_SUPPORT}. Urgent safety problems should go to local emergency services first.`
				]
			},
			{
				heading: 'Security',
				body: [
					'We encrypt data, limit access by role, rate limit abuse, and review dependencies and access regularly. Found a vulnerability? Email security@better-guests.com and we will respond within 3 business days.'
				]
			}
		]
	},
	help: {
		title: 'Help',
		lead: 'Answers and ways to reach us.',
		sections: [
			{
				heading: 'Bookings',
				list: [
					'Find your trips under Trips after signing in.',
					'Cancellation and refund terms are on each listing before you book.',
					'Not paid yet? A booking is confirmed only after payment succeeds.'
				]
			},
			{
				heading: 'Verification',
				list: [
					'Verification takes about two minutes and is done once.',
					'Stuck in review? We usually clear it within one business day.',
					'See the identity verification notice for what is collected.'
				]
			},
			{
				heading: 'Contact us',
				body: [
					`Email ${CONTACT_SUPPORT}. We reply within one business day. To report a listing, use the Report this listing link on the stay page.`
				]
			}
		]
	},
	'how-it-works': {
		title: 'How verification works',
		lead: 'Verified once. Welcome everywhere.',
		sections: [
			{
				heading: 'One quick check',
				body: [
					'You scan a government ID and take a selfie. It takes about two minutes. We confirm the ID is real and matches you.'
				]
			},
			{
				heading: 'What hosts see',
				body: [
					'Hosts see a short confirmation such as “ID matched · 6 stays · 5.0”. They never see your ID, your selfie or your address.'
				]
			},
			{
				heading: 'Your data',
				body: [
					'Scans are processed by our verification provider and deleted on a fixed schedule. Read the identity verification notice for details and your consent choices.'
				]
			},
			{
				heading: 'Why it matters',
				body: [
					'Verified guests mean fewer cancellations and safer stays for hosts, and verified hosts mean the place you book is real.'
				]
			}
		]
	},
	host: {
		title: 'For hosts',
		lead: 'List your place for guests who are already trusted.',
		sections: [
			{
				heading: 'What you get',
				list: [
					'Every guest is identity verified before they can request your place.',
					'Payments confirmed before the booking is confirmed.',
					'Overlapping bookings are blocked automatically.'
				]
			},
			{
				heading: 'What we ask',
				list: [
					'Be 18 or older and complete verification.',
					'Describe your place honestly with current photos.',
					'Hold any permits or licenses your area requires.',
					'Honor confirmed bookings.'
				]
			},
			{
				heading: 'Get started',
				body: [`Email ${CONTACT_SUPPORT} to apply as a host and we will walk you through it.`]
			}
		]
	}
};

export const slugs = Object.keys(pages);

export const legalFooterLinks = [
	{ href: '/privacy', label: 'Privacy' },
	{ href: '/terms', label: 'Terms' },
	{ href: '/cookies', label: 'Cookies' },
	{ href: '/dmca', label: 'Copyright' },
	{ href: '/accessibility', label: 'Accessibility' },
	{ href: '/identity-verification', label: 'Identity verification' },
	{ href: '/email-preferences', label: 'Email preferences' }
];

export const BIOMETRIC_CONSENT_TEXT =
	'I consent to Better Guests and its identity provider scanning my government ID and my face to verify me, and to the use and deletion of that data as described in the identity verification notice.';

export const MINIMUM_AGE = 18;
export const BIOMETRIC_POLICY_VERSION = UPDATED;
