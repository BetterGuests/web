import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	businessDetails,
	emptyHostJoinForm,
	firstFieldWithError,
	fullPhoneNumber,
	normalizeWebsite,
	PMS_CHOICES,
	signUpParams,
	validateHostJoin,
	type HostJoinForm
} from '#lib/onboarding/hostJoin.ts';

function filledForm(): HostJoinForm {
	return {
		...emptyHostJoinForm(),
		firstName: ' Ada ',
		lastName: 'Lovelace',
		email: ' Ada@Example.com ',
		phone: '(865) 555-0123',
		companyName: 'Smoky Stays',
		propertyCount: '6-20',
		pms: 'hostaway',
		website: 'smokystays.com',
		line1: '1 Main St',
		city: 'Knoxville',
		region: 'TN',
		postalCode: '37902'
	};
}

void test('a fully filled form has no errors', () => {
	assert.deepEqual(validateHostJoin(filledForm()), {});
});

void test('an empty form asks for every required field and leaves optional ones alone', () => {
	const errors = validateHostJoin(emptyHostJoinForm());
	assert.ok(errors.firstName && errors.email && errors.phone && errors.pms && errors.postalCode);
	assert.equal(errors.line2, undefined);
	assert.equal(errors.website, undefined);
});

void test('hosting without a property system is not a choice', () => {
	const choices: readonly string[] = PMS_CHOICES.map(({ value }) => value);
	assert.ok(choices.includes('hospitable'));
	assert.equal(choices.includes('none'), false);
});

void test('the website is optional but must look like a web address when given', () => {
	assert.equal(validateHostJoin({ ...filledForm(), website: '' }).website, undefined);
	assert.ok(validateHostJoin({ ...filledForm(), website: 'not a site' }).website);
});

void test('a website without a scheme gets https', () => {
	assert.equal(normalizeWebsite('smokystays.com'), 'https://smokystays.com');
	assert.equal(normalizeWebsite('http://smokystays.com/x'), 'http://smokystays.com/x');
	assert.equal(normalizeWebsite('   '), null);
});

void test('a phone number gets the dial code of the chosen country', () => {
	assert.equal(fullPhoneNumber('us', '(865) 555-0123'), '+18655550123');
	assert.equal(fullPhoneNumber('mx', '55 1234 5678'), '+525512345678');
});

void test('an international number must carry its own plus sign', () => {
	assert.equal(fullPhoneNumber('international', '+44 20 7946 0958'), '+442079460958');
});

void test('too few phone digits is an error', () => {
	assert.ok(validateHostJoin({ ...filledForm(), phone: '555' }).phone);
});

void test('the first field with an error follows page order', () => {
	const errors = validateHostJoin({ ...filledForm(), email: 'nope', city: '' });
	assert.equal(firstFieldWithError(errors), 'email');
	assert.equal(firstFieldWithError({}), null);
});

void test('sign-up params trim names, lowercase the email and carry the business details', () => {
	const params = signUpParams(filledForm());
	assert.equal(params.emailAddress, 'ada@example.com');
	assert.equal(params.firstName, 'Ada');
	assert.equal(params.unsafeMetadata.business.companyName, 'Smoky Stays');
	assert.equal(params.unsafeMetadata.business.website, 'https://smokystays.com');
});

void test('business details keep the optional second address line empty by default', () => {
	assert.equal(businessDetails(filledForm()).address.line2, '');
});
