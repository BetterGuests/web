import {
	CONTACT_ACCESS,
	CONTACT_DMCA,
	CONTACT_LEGAL,
	CONTACT_PRIVACY,
	CONTACT_SUPPORT
} from '#lib/content/contacts.ts';
import type { FooterLink, LegalPage } from '#lib/content/types.ts';

export const UPDATED = 'November 22, 2026';
const DOCUMENT_POLICY_UPDATED = 'December 5, 2026';
const ANALYTICS_UPDATED = 'December 5, 2026';
const PICKS_UPDATED = 'November 29, 2026';
const HEALTH_DATA_UPDATED = 'November 30, 2026';
const BIOMETRIC_POLICY_UPDATED = 'December 3, 2026';
const SIGN_IN_UPDATED = 'December 27, 2026';
const PRIVACY_UPDATED = 'December 27, 2026';

export const pages: Readonly<Record<string, LegalPage>> = {
	privacy: {
		title: 'Privacy policy',
		lead: 'What we collect, why we collect it, who sees it, and the choices you have.',
		legal: true,
		updated: PRIVACY_UPDATED,
		sections: [
			{
				heading: 'What we collect',
				list: [
					'Account details: name, email address, date of birth and profile photo, handled through our sign in provider.',
					'Booking details: stays you view, save, request and book, dates, guest counts and messages with hosts.',
					'Booking on a host’s own site: when you go to a host’s Hospitable checkout to reserve, we save the email address we sent there for 30 days, to match your booking to your visit. If a host confirms that a booking was yours, we also remember the email address it was booked with, so we can match your next one. We keep that one until you delete your account.',
					'Booking email address: for some stays, we give the host’s checkout an email address we made for that booking instead of yours. Emails sent to it come to us, and we pass them on to your own inbox. When the host writes to you, we copy the message into your Better Guests chat, and we send your chat messages back to the host from that address. We save the address, the stay it is for and where to send replies, and delete them 60 days after the stay or when you delete your account. We do not save the emails themselves on our servers. Our email provider handles them and holds copies for a limited time.',
					'Picks email: only if you turn it on, the places you search for and the stays you look at while signed in, kept for up to 90 days. Turning it off deletes them.',
					'Host billing details: handled by Stripe. We keep a billing reference and the last four digits of a card, never the full card number. Guests do not pay through Better Guests.',
					'Identity verification: photos of your government ID, which we delete after review, and the result of the check. See the identity verification notice.',
					'Calendar links: if you connect another site’s calendar, we save the link, read it about every 15 minutes and keep only the blocked dates. The calendar link we give you shows your booked dates, without guest names, to anyone who has it.',
					'Hosting documents: proof that you control a home you list, such as a utility bill, deed, lease or property tax bill. See the identity verification notice for who holds it and for how long.',
					'Property system imports: if you import places from Guesty, Hostaway or Lodgify, you give us a key from that system. We send it back to that system to read your places, and do not store it. With Hospitable you give us a personal access token instead. We store it only in a locked form that our staff cannot read, use it to read your places, prices, calendar, bookings and the messages with guests we sent you, and delete it when you remove it. We copy those messages into your Better Guests chat with that guest. Guesty answers with a temporary access pass, which stays in our server’s memory for up to a day. We save the places you import as drafts, with their details, address, photos and any price we can use. Your browser loads preview photos straight from that system or its photo host.',
					'Device and usage data: collected by our analytics providers, PostHog on every visit and Google Analytics only if you accept cookies. It covers the pages you open, including their full web address, the site that sent you, links you follow to other sites, time on a page, page speed, device and connection details, your approximate location, and whether you started signing up, joined the waitlist, requested a booking or published a listing. PostHog sets no cookie that identifies you. Google Analytics does, and only after you accept. See the cookie policy for how to opt out.',
					'Error records: errors on our servers, so we can fix them.'
				]
			},
			{
				heading: 'Signing in with Google',
				body: [
					'You can sign in or connect your account with Google. Our sign in provider, Clerk, handles this for us. We never see your Google password.'
				],
				list: [
					'Google: your name, email address and profile picture.',
					'We no longer offer Facebook sign in. If you used it before, we may still hold the name, email address and profile picture we got from Facebook.',
					'We use this only to create your account, sign you in, fill in your profile, contact you about your account and keep it secure.',
					'We do not ask for your contacts, friends, posts, files or calendar, and we never post for you.',
					'We do not sell this information, use it for advertising or use it to train AI models.',
					'Our use of information received from Google APIs follows the Google API Services User Data Policy, including its Limited Use requirements.'
				]
			},
			{
				heading: 'Connecting an AI assistant',
				body: [
					'You can connect an AI assistant, such as Claude or ChatGPT, to your Better Guests account. You sign in with us and choose whether to allow it.'
				],
				list: [
					'It can search stays, get prices, send booking requests and read your bookings. It is told to show you the price and ask you before it sends a request.',
					'It cannot read your messages or ID documents, cancel bookings or change your account.',
					'What it reads from us goes to the company that runs the assistant, which handles it under its own privacy policy.',
					'We keep the app’s name and web addresses for signing in, a scrambled form of its sign in passes, and when they were last used.',
					'To disconnect an app, open Settings and choose Connected apps. Deleting your account disconnects every app.'
				]
			},
			{
				heading: 'How we use it',
				list: [
					'To run bookings and hosting.',
					'To verify guests and hosts so every stay is trusted.',
					'To check listings with software. Our own software looks at listing photos and photos sent in messages. It checks what a photo shows and reads any text in it. It can turn down a photo that does not show the place, is not safe, or shows contact, payment or private details. When it is not sure about a listing photo, a person on our team looks at it. It also reads hosting documents for the name, address and date, and can approve a utility bill that clearly matches. Software never rejects a hosting document; a person does. If you think a decision about a photo or document is wrong, email us and a person will review it.',
					'To keep the service safe, prevent fraud and enforce our terms.',
					'To send service messages about your trips and account.',
					'To see how the site is used and make it faster.',
					'To send marketing only if you opted in. You can opt out at any time.'
				]
			},
			{
				heading: 'Who we share it with',
				body: [
					'We share only what is needed with hosts, our billing provider (Stripe), our sign in provider (Clerk), our hosting and email providers, the company that runs an AI assistant you connect, our analytics providers (PostHog, and Google if you accept cookies), our live chat provider (tawk.to) if you start a chat, and authorities when the law requires it. We do not sell your personal information.',
					'When you go to a host’s Hospitable checkout to reserve, we send Hospitable your name, your email address or the one we made for the booking, and your phone number, if we have them, with your dates and guest counts, so the checkout can be filled in for you. Hospitable and the host handle them under their own privacy policies.'
				]
			},
			{
				heading: 'How we protect it',
				body: [
					'Data is encrypted in transit and at rest. Access is limited by role, and database rows are protected so people only see their own data. We keep personal data only as long as needed. The section on deleting your account explains what is removed and what we keep.'
				]
			},
			{
				heading: 'Your rights',
				body: [
					'Depending on where you live, you can access, correct, delete or export your data, object to or limit certain uses, and withdraw consent. Residents of California, the EU and the UK have specific rights under the CCPA, GDPR and UK GDPR. Email the address below and we respond within 30 days.'
				]
			},
			{
				heading: 'Deleting your account and data',
				body: [
					'To delete your account, open Settings from your profile menu and choose Delete account. Hosts with an unpaid Better Guests bill may be asked to settle it first.'
				],
				list: [
					'We delete your sign in, including any Google or Facebook connection, your name and photos, your date of birth, notifications, email preferences, calendar links, feedback and the email addresses we saved to match your bookings, and we start deleting your ID check data. Your reviews and listings no longer show your name.',
					'Your listings are taken off the site. Upcoming bookings at your places are cancelled. Trips you booked as a guest are not cancelled by deleting your account, so cancel them first.',
					'We keep booking, billing, safety report and ban records, your agreement records, messages and review text, and the addresses of places that had bookings, for as long as we need them for the other person, to resolve disputes and to meet legal duties. Some hosting documents and held ID records are kept until their set period ends.',
					`To ask us to delete anything else, including anything we got from Google or Facebook, or if you cannot sign in, email ${CONTACT_PRIVACY} from the address on your account. We respond within 30 days and keep only what the law requires.`,
					'To disconnect one service and keep your account, email us.',
					'You can also remove Better Guests in your Google or Facebook account settings. That stops further access but does not delete your Better Guests account or data.'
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
		updated: SIGN_IN_UPDATED,
		sections: [
			{
				heading: 'Who can use Better Guests',
				body: [
					'You must be at least 18, able to form a binding contract, and give accurate information. One person, one account. You are responsible for activity on your account.'
				]
			},
			{
				heading: 'Signing in with Google',
				body: [
					'You may sign in with a Google account that belongs to you. Google’s own terms and privacy policy also apply to your account with them.',
					'Keep that account secure, because anyone who can use it may be able to use your Better Guests account. If you lose access to it, sign in another way you have added or contact support.',
					'We do not control Google’s service and are not responsible if it is unavailable. Google does not sponsor or endorse Better Guests. The privacy policy explains what we get from Google and how to delete it.'
				]
			},
			{
				heading: 'Verification',
				body: [
					'Guests and hosts are verified before booking or hosting. Verification is required, may be repeated, and can be refused or removed if information is false or unsafe.'
				]
			},
			{
				heading: 'Bookings and payment',
				list: [
					'A booking is confirmed when the host approves your request.',
					'Prices shown are calculated by us, not in your browser, and are fixed when you send your request.',
					'Better Guests does not take payment from guests. After the host confirms, you pay the host directly.',
					'Credits and promo codes are single use and have no cash value unless stated.'
				]
			},
			{
				heading: 'Cancellations',
				list: [
					'A host has 12 hours to answer a request, never past check-in. If they do not, the request ends.',
					'You can cancel a request before the host answers.',
					'Confirmed bookings are non-refundable. If you cancel, change your plans, do not arrive or leave early, the host does not have to return any money you paid.',
					'The host gives the guest discount up front in place of refunds.',
					'The no refund rule does not apply if the host cancels, you cannot get in or the place is not as described. It also does not limit any refund the law entitles you to.',
					'Hosts cannot cancel after check-in without our team. Three host cancellations in 12 months pause the listing.',
					'If you cannot get in or the place is not as described, report it on your trip page within 24 hours of check-in. Our team reviews it.'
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
					'Misreporting a booking to avoid fees.',
					'Discrimination against guests or hosts.',
					'Using the service for anything unlawful.'
				]
			},
			{
				heading: 'Liability',
				body: [
					'Stays are provided by independent hosts. To the fullest extent the law allows, our liability is limited to the fees you paid us in the 12 months before the claim. Nothing here limits rights you cannot waive by law.'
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
		updated: ANALYTICS_UPDATED,
		sections: [
			{
				heading: 'Essential cookies',
				body: [
					'Always on. They keep you signed in, protect forms against forgery and remember your consent choice. The service does not work without them.'
				]
			},
			{
				heading: 'Live chat',
				body: [
					'Our help page offers live chat run by tawk.to. It loads only after you choose to start a chat, and then sets its own cookies to keep your conversation open.'
				]
			},
			{
				heading: 'Analytics',
				body: [
					'PostHog is on for every visit, without a cookie that identifies you.',
					'Google Analytics, loaded through Google Tag Manager, is off until you accept cookies. If you accept, Google sets cookies that identify your browser across visits and receives the pages you open, your browser and device details and your IP address. If you decline, it never loads.',
					'PostHog receives the pages you open, their full web address, the site that sent you, your browser and device details and your IP address, which it uses to work out your approximate location. It keeps its visit code in the page’s memory only, so it stores nothing in your browser and a new visit starts a new code. It does not record your screen or what you type.',
					'Your browser stores a note that your waitlist signup was counted, so it is counted once. If you turn analytics off, it also stores that choice.'
				]
			},
			{
				heading: 'Advertising',
				body: [
					'Off until you accept. If you accept, we may load advertising tags such as the Meta Pixel. If you decline, they never load.'
				]
			},
			{
				heading: 'Your choices',
				list: [
					'Change your Google Analytics and advertising choice any time from the cookie settings link in the footer. Declining stops Google from your next page; clear your cookies to remove ones it already set.',
					'Turn analytics off in this browser by adding ?analytics=false to the end of a page address and opening it. This turns off both PostHog and Google Analytics. Use ?analytics=true to turn them back on.',
					'Clear cookies in your browser settings.',
					'Use a browser or extension that sends a Global Privacy Control or Do Not Track signal. Our analytics, Google Analytics included, then records nothing, and we honor Global Privacy Control for advertising.'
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
		lead: 'What happens when you verify your ID, and how we get your consent.',
		legal: true,
		updated: DOCUMENT_POLICY_UPDATED,
		sections: [
			{
				heading: 'What we collect',
				body: [
					'Photos of your driver’s license or state ID (front and back), or your passport photo page.'
				]
			},
			{
				heading: 'How it is checked',
				body: [
					'Our own server reads the barcode or the passport’s machine-readable lines, then a member of our team looks at the photos. We don’t read the barcode if you ask us not to, or for a license from a state that limits barcode reading (Texas, Virginia, Oregon and Nebraska); New Hampshire and Rhode Island licenses can’t be uploaded, so we ask for a passport instead. If you don’t have one, you can ask for a short live video call where a team member looks at your license on camera. We don’t record the call or keep any details from the license, only that you were verified, when and by whom. We do not ask for a selfie and we do not scan or measure your face: the optional selfie check is not offered in any state right now. We do not send your ID or selfie to another verification company or to AI services. The optional selfie is covered by our biometric data policy at better-guests.com/biometric-policy.'
				]
			},
			{
				heading: 'Consent',
				body: [
					'We ask for your agreement on screen before you add any photo. If you do not agree, you can still browse.'
				]
			},
			{
				heading: 'Why and how long',
				list: [
					'Purpose: to confirm that our team has reviewed a government ID for your account, to keep guests and hosts safe.',
					'We keep the result and the type of document. For a passport we also keep the issuing country and the month it expires. We do not keep your name, document number, birth date or anything read from a license barcode.',
					'Photos are deleted right after a decision, or if you cancel or the check expires. If no one reviews them within 7 days, they are deleted and you can try again. A legal hold can require us to keep them longer, and copies in backups remain until the backups expire.',
					`If you verified before November 29, 2026, an outside provider ran your check and we may still hold the name from your ID. To have that data deleted, email ${CONTACT_PRIVACY}.`
				]
			},
			{
				heading: 'Who sees it',
				body: [
					'Only members of our team who review ID checks see your photos. Hosts see only a confirmation, never your ID. We share it only when a court issues a valid warrant or subpoena for it, or when you agree.'
				]
			},
			{
				heading: 'Hosting documents',
				body: [
					'We may ask you to show that you may list a home. Owners send a deed, property tax bill or utility bill. Company owners add company registration and, if needed, a letter of authority. Property managers add a management agreement. Renters send a lease and the landlord’s written permission. Managers and renters also give the owner’s name and an email or phone number, which our team may use to confirm permission, and the date it ends.'
				],
				list: [
					'Our software reads each document for the name, address and date. A utility bill can be approved automatically when it names you as on an ID name we hold from an earlier check, shows the listing’s address and is less than 90 days old. Our team reviews every other document, can check any automatic approval and can withdraw it. We store the file ourselves and only our team can see it. We delete a rejected file soon after it is rejected, an approved file 90 days after approval, and the file behind a withdrawn approval 90 days after we withdraw it. A file waiting for review is kept until we decide. Supporting files follow the same schedule, and the owner’s name and contact are erased when the main file is deleted. When a permission end date passes, we withdraw the approval. If you delete a draft listing, its photos and documents are deleted too, unless we withdrew an approval on it in the last 90 days, in which case the listing cannot be deleted yet.'
				]
			},
			{ heading: 'Contact', body: [`Questions or deletion requests: ${CONTACT_PRIVACY}`] }
		]
	},
	'biometric-policy': {
		title: 'Biometric data policy',
		lead: 'How we handle face data from the optional selfie check, how long we keep it, and when we destroy it.',
		legal: true,
		updated: BIOMETRIC_POLICY_UPDATED,
		sections: [
			{
				heading: 'When this applies',
				body: [
					'Right now we don’t offer the selfie check in any state, so we collect no face data from anyone. This policy says how we would handle it if we offer the selfie in future; the ID check screen would show it and ask for your consent first.',
					'It would apply only if you choose the optional selfie when you verify your ID. Verifying with your ID alone never involves face data, and choosing not to add a selfie never stops you from booking or hosting.'
				]
			},
			{
				heading: 'Who can choose it',
				list: [
					'Adults who have confirmed their age.',
					'People who live in, and are right now in, a US state where we offer it. Today that is no state. The ID check screen shows whether it is offered for you.',
					'We never offer it to anyone who lives in or is in Colorado, Illinois, Maryland, Oregon, Texas or Washington, or who is outside the United States.',
					'If your license or state ID is from a state where we don’t offer it, or its barcode can’t be read, we don’t compare faces and we delete your selfie right away.'
				]
			},
			{
				heading: 'What we collect and why',
				body: [
					'A selfie. Our own server measures the face in your selfie and the face on your ID photo and scores how alike they are. The only purpose is to help a member of our team decide whether the ID is yours. A person always makes the decision; the score never passes or fails you by itself.'
				]
			},
			{
				heading: 'Retention and destruction schedule',
				list: [
					'Face measurements: never saved. They exist only in memory for the comparison and are discarded within seconds.',
					'The similarity score, whether a comparison ran, and whether more than one face was in the selfie: destroyed as soon as your check is decided.',
					'Your selfie photo: deleted with your ID photos right after the decision, or after 7 days if no one has reviewed it, or when you cancel or withdraw.',
					'In every case we destroy biometric data once the purpose of collecting it has been satisfied, and never later than 3 years after your last interaction with us, whichever comes first. A court order or legal hold can require us to keep it longer, and copies in encrypted backups remain until those backups expire.'
				]
			},
			{
				heading: 'No sale, no sharing',
				body: [
					'We never sell, lease, trade or otherwise profit from biometric data. We don’t disclose it to anyone outside BetterGuests unless you agree, it is needed to finish a transaction you asked for, or the law, a valid warrant or a subpoena requires it. The comparison runs on our own servers; no outside company or AI service receives your selfie.'
				]
			},
			{
				heading: 'How we protect it',
				body: [
					'We store and protect biometric data with at least the same care we use for other confidential and sensitive information: a private storage area, access limited to the team members who review ID checks, a record of every view, and encryption in transit and at rest.'
				]
			},
			{
				heading: 'Your consent and your choices',
				list: [
					'We ask for your written consent, signed electronically on screen, before we collect any selfie. It is separate from our terms.',
					'Before you send your check, you can switch to ID only and your selfie is deleted.',
					'After you send it and before a decision, you can withdraw the check from the review screen. Your photos and score are deleted right away, and you can start again with ID only. Once a decision is made nothing is left to delete.',
					`You can ask what we hold about you, or ask us to delete it, at ${CONTACT_PRIVACY}.`
				]
			},
			{ heading: 'Contact', body: [`Questions: ${CONTACT_PRIVACY}`] }
		]
	},
	'consumer-health-data': {
		title: 'Consumer health data privacy policy',
		lead: 'For Washington and Nevada residents: how we handle data their laws treat as consumer health data.',
		legal: true,
		updated: HEALTH_DATA_UPDATED,
		sections: [
			{
				heading: 'What this covers',
				body: [
					'Washington’s My Health My Data Act and Nevada’s consumer health data law can treat images of a face, such as the photo on a driver’s license or passport, as biometric data. We collect such images only for the ID check. We never collect health information, and we never measure faces for anyone in Washington.'
				]
			},
			{
				heading: 'What we collect and why',
				list: [
					'Photos of your ID, only when a booking needs an ID check, so a member of our team can confirm a real government ID was shown for your account.',
					'The optional selfie isn’t offered in any state right now, and never in Washington. If we offer it in future and you choose it, our server also measures the face in your selfie and on your ID photo to compare them. Nevada’s law treats that as biometric data; we ask for your separate written consent first, and our biometric data policy at better-guests.com/biometric-policy explains how long we keep it.',
					'We do not collect any other consumer health data.'
				]
			},
			{
				heading: 'Your consent',
				body: [
					'We ask for your separate consent on screen before you add any ID photo. You can withdraw it before you send your check, and your photos are deleted.'
				]
			},
			{
				heading: 'Sharing',
				body: [
					'We do not sell this data and do not share it with anyone outside BetterGuests, except when the law, a valid warrant or a subpoena requires it. Hosts see only a confirmation that an ID was reviewed.'
				]
			},
			{
				heading: 'How long we keep it',
				body: [
					'ID photos are deleted right after a decision, after 7 days if no one has reviewed them, or when you cancel.'
				]
			},
			{
				heading: 'Your rights',
				list: [
					`Ask whether we hold consumer health data about you, get a copy, or have it deleted, at ${CONTACT_PRIVACY}.`,
					'Withdraw your consent at any time; we will not refuse to serve you for doing so beyond what the ID check itself needs.',
					`If we decline your request, you can appeal by replying to our answer or writing to ${CONTACT_PRIVACY}; a different person reviews it. You can also contact your state attorney general.`
				]
			},
			{ heading: 'Contact', body: [`Questions: ${CONTACT_PRIVACY}`] }
		]
	},
	'email-preferences': {
		title: 'Email preferences and unsubscribe',
		lead: 'You decide which emails you get.',
		legal: true,
		updated: PICKS_UPDATED,
		sections: [
			{
				heading: 'Marketing email',
				body: [
					'We send marketing only to people who opted in. Every marketing email has a one click unsubscribe link that needs no login, and we honor it within 10 days, usually immediately.',
					'The weekly picks email is off until you turn on Stays picked for you in your notification settings. It uses the places you search for and the stays you look at while signed in. Turning it off or unsubscribing deletes that history.'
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
				heading: 'How we check guests and hosts',
				body: [
					'Every guest verifies a mobile number and accepts our guest agreement before booking. Our team also reviews a government ID when a booking needs it, for example a long or high-value stay, or when the host asks. Every host passes an ID review before their first listing goes live. Hosts see a confirmation, not your documents. An ID review shows a real document was shown; it isn’t a background check.'
				]
			},
			{
				heading: 'Payments',
				body: [
					'Better Guests does not take guest payments. Guests pay the host directly after the host confirms.'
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
	ai: {
		title: 'Book with AI',
		lead: 'Ask Claude, ChatGPT or another AI assistant to find and request a Better Guests stay.',
		sections: [
			{
				heading: 'What your assistant can do',
				list: [
					'Search stays by place, dates and guests',
					'Read a stay’s details',
					'Get the exact price for your dates',
					'Send a booking request, which the host approves or declines',
					'Check your bookings'
				]
			},
			{
				heading: 'Connect it',
				body: [
					'Add Better Guests as a custom connector (MCP server) in your assistant’s settings, with this address: https://api.better-guests.com/mcp',
					'In Claude: Settings, Connectors, Add custom connector. In ChatGPT: Settings, Apps and Connectors, Create (developer mode).',
					'You can search without signing in. To book or see your bookings, sign in to Better Guests when your assistant asks, then choose Allow.'
				]
			},
			{
				heading: 'Before it books',
				body: [
					'Your assistant is told to show you the total and ask before it sends a request. Read the total and dates before you say yes. You pay the host directly after they confirm; your assistant cannot pay anyone.'
				]
			},
			{
				heading: 'What it cannot do',
				body: [
					'It cannot read your messages or ID documents, cancel bookings or change your account. Disconnect it at any time in Settings, Connected apps.'
				]
			}
		]
	}
};

export const legalFooterLinks: readonly FooterLink[] = [
	{ href: '/privacy', label: 'Privacy' },
	{ href: '/terms', label: 'Terms' },
	{ href: '/cookies', label: 'Cookies' },
	{ href: '/dmca', label: 'Copyright' },
	{ href: '/accessibility', label: 'Accessibility' },
	{ href: '/identity-verification', label: 'Identity verification' },
	{ href: '/biometric-policy', label: 'Biometric data policy' },
	{ href: '/consumer-health-data', label: 'Consumer health data' },
	{ href: '/email-preferences', label: 'Email preferences' }
];
