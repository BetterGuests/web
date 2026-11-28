import type { CashbackMoney } from './types.ts';

export function cashbackUndelivered(money: Pick<CashbackMoney, 'cashbackRefund'>): boolean {
	return money.cashbackRefund === 'pending' || money.cashbackRefund === 'failed';
}

export function cashbackDeliveryNote(
	money: Pick<CashbackMoney, 'cashbackRefund' | 'settlement'>
): string {
	if (money.cashbackRefund === 'failed') {
		return 'Your cash back did not reach your card. Our team has to send it another way.';
	}
	if (money.cashbackRefund === 'pending' && money.settlement === 'settled') {
		return 'Your cash back is being sent to your card.';
	}
	return '';
}
