import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	STEPS,
	blankForm,
	blankOwner,
	fromTalusDate,
	missingFor,
	readForm,
	readOnFile,
	toTalusDate,
	toWire,
	type PayoutForm
} from './application.ts';

function filledIndividual(): PayoutForm {
	const form = blankForm();
	form.owner = {
		...blankOwner(),
		firstName: 'Sam',
		lastName: 'Rivers',
		email: 'sam@example.test',
		phone: '+1 (512) 555-0100',
		birthDate: '1985-02-03',
		ssn: '123-45-6789',
		home: { address: '1 Elm St', city: 'Austin', state: 'tx', zip: '78701' }
	};
	form.startedOn = '2024-01-01';
	form.bankName = 'Chase';
	form.routingNumber = '021000021';
	form.accountNumber = '000123456789';
	form.accountNumberAgain = '000123456789';
	form.website = 'https://better-guests.com/hosts/sam';
	form.monthly = '$8,000';
	form.typical = '900';
	form.largest = '2500';
	form.amexMonthly = '1000';
	return form;
}

void test('dates move between the date picker and the payments partner format', () => {
	assert.equal(toTalusDate('1985-02-03'), '02/03/1985');
	assert.equal(fromTalusDate('02/03/1985'), '1985-02-03');
	assert.equal(toTalusDate(''), '');
	assert.equal(fromTalusDate('1985-02-03'), '');
});

void test('a host on their own is sent as a sole proprietor using their own details', () => {
	const wire = toWire(filledIndividual());
	assert.equal(wire.business_type, 'Sole Proprietor');
	assert.equal(wire.tin_type, 'SSN');
	assert.equal(wire.tin, '123456789');
	assert.equal(wire.legal_business_name, 'Sam Rivers');
	assert.equal(wire.legal_phone, '5125550100');
	const owner = wire.owner_one as Record<string, unknown>;
	assert.equal(owner.ownership_percentage, '100');
	assert.equal(owner.job_title, 'Owner');
	assert.equal(owner.date_of_birth, '02/03/1985');
	assert.deepEqual(wire.legal_business_address, {
		address: '1 Elm St',
		city: 'Austin',
		state: 'TX',
		zip: '78701'
	});
	const bank = wire.bank_account as Record<string, unknown>;
	assert.equal(bank.account_holder_name, 'Sam Rivers');
	const sales = wire.current_sales as Record<string, unknown>;
	assert.equal(sales.average_monthly_in_credit_card, '8000');
	assert.equal(sales.average_amex_ticket_value, '900');
	assert.equal(wire.owner_two, undefined);
});

void test('a company sends its own name, EIN and other owners', () => {
	const form = filledIndividual();
	form.asCompany = true;
	form.companyType = 'Limited Liability (LLC)';
	form.legalName = 'Rivers Stays LLC';
	form.ein = '12-3456789';
	form.owner.jobTitle = 'Partner';
	form.owner.ownership = '60';
	form.others = [{ ...form.owner, firstName: 'Ana', jobTitle: 'Partner', ownership: '40' }];
	const wire = toWire(form);
	assert.equal(wire.tin, '123456789');
	assert.equal(wire.tin_type, 'EIN');
	assert.equal(wire.legal_business_name, 'Rivers Stays LLC');
	assert.equal((wire.owner_two as Record<string, unknown>).first_name, 'Ana');
	assert.deepEqual(missingFor('business', form, readOnFile({})), []);
	form.others = [{ ...form.owner, firstName: 'Ana', jobTitle: 'Partner', ownership: '50' }];
	assert.deepEqual(missingFor('business', form, readOnFile({})), [
		'Ownership adds up to more than 100%'
	]);
});

void test('every step of a filled form is complete', () => {
	const form = filledIndividual();
	for (const step of STEPS) assert.deepEqual(missingFor(step, form, readOnFile({})), [], step);
});

void test('numbers already on file can be left blank, but nothing else can', () => {
	const form = filledIndividual();
	form.owner.ssn = '';
	form.routingNumber = '';
	form.accountNumber = '';
	form.accountNumberAgain = '';
	assert.deepEqual(missingFor('you', form, readOnFile({})), ['Your Social Security number']);
	const onFile = readOnFile({ routing_number: '0021', account_number: '4321', ssn: ['6789'] });
	assert.deepEqual(missingFor('you', form, onFile), []);
	assert.deepEqual(missingFor('bank', form, onFile), []);
	form.accountNumber = '1234';
	assert.deepEqual(missingFor('bank', form, onFile), ['Matching account numbers']);
});

void test('a saved application reads back into the form without secrets', () => {
	const form = readForm({
		business_type: 'Corporation',
		legal_business_name: 'Rivers Inc',
		business_established_date: '01/01/2024',
		owner_one: { first_name: 'Sam', date_of_birth: '02/03/1985', ssn: '' },
		owner_two: { first_name: 'Ana', ownership_percentage: 40 },
		owner_three: { first_name: '' },
		bank_account: { bank_name: 'Chase' },
		current_sales: { average_monthly_in_credit_card: 8000 }
	});
	assert.equal(form.asCompany, true);
	assert.equal(form.legalName, 'Rivers Inc');
	assert.equal(form.startedOn, '2024-01-01');
	assert.equal(form.owner.birthDate, '1985-02-03');
	assert.equal(form.others.length, 1);
	assert.equal(form.others[0]?.ownership, '40');
	assert.equal(form.monthly, '8000');
	assert.equal(form.owner.ssn, '');
	assert.equal(readForm({ business_type: 'Sole Proprietor' }).asCompany, false);
	assert.equal(readForm({}).asCompany, false);
});
