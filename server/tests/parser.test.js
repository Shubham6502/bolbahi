import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTransactionSpeech } from '../src/services/transactionParser.js';

const KNOWN_CUSTOMERS = [
  { id: 1, name: 'Ramesh' },
  { id: 2, name: 'Amit' },
  { id: 3, name: 'Suresh' },
  { id: 4, name: 'Rahul' },
  { id: 5, name: 'Priya' },
];

test('parses Marathi credit sale sentence with Devanagari digits', () => {
  const result = parseTransactionSpeech(
    'आज रमेशला ५०० रुपयांचा माल उधारीवर दिला.',
    KNOWN_CUSTOMERS
  );
  assert.equal(result.isValid, true);
  assert.equal(result.customerName, 'Ramesh');
  assert.equal(result.customerId, 1);
  assert.equal(result.amount, 500);
  assert.equal(result.type, 'credit_sale');
  assert.equal(result.currency, 'INR');
});

test('parses Hindi credit sale sentence', () => {
  const result = parseTransactionSpeech(
    'आज मैंने रमेश को 500 रुपये का सामान उधार दिया।',
    KNOWN_CUSTOMERS
  );
  assert.equal(result.isValid, true);
  assert.equal(result.customerName, 'Ramesh');
  assert.equal(result.amount, 500);
  assert.equal(result.type, 'credit_sale');
});

test('parses English credit sale sentence', () => {
  const result = parseTransactionSpeech(
    'I gave Ramesh goods worth 500 rupees on credit today.',
    KNOWN_CUSTOMERS
  );
  assert.equal(result.isValid, true);
  assert.equal(result.customerName, 'Ramesh');
  assert.equal(result.amount, 500);
  assert.equal(result.type, 'credit_sale');
});

test('parses required mixed Marathi-English and Hindi-English test utterances', () => {
  const r1 = parseTransactionSpeech('Ramesh la 500 rupayanchi udhari dili.', KNOWN_CUSTOMERS);
  assert.equal(r1.isValid, true);
  assert.equal(r1.customerName, 'Ramesh');
  assert.equal(r1.amount, 500);
  assert.equal(r1.type, 'credit_sale');

  const r2 = parseTransactionSpeech('Amit la 300 rupay dile.', KNOWN_CUSTOMERS);
  assert.equal(r2.isValid, true);
  assert.equal(r2.customerName, 'Amit');
  assert.equal(r2.amount, 300);
  assert.equal(r2.type, 'credit_sale');

  const r3 = parseTransactionSpeech('Suresh gave 700 rupees on credit.', KNOWN_CUSTOMERS);
  assert.equal(r3.isValid, true);
  assert.equal(r3.customerName, 'Suresh');
  assert.equal(r3.amount, 700);
  assert.equal(r3.type, 'credit_sale');

  const r4 = parseTransactionSpeech('Rahul paid me 1000 rupees.', KNOWN_CUSTOMERS);
  assert.equal(r4.isValid, true);
  assert.equal(r4.customerName, 'Rahul');
  assert.equal(r4.amount, 1000);
  assert.equal(r4.type, 'payment_received');
});

test('flags ambiguous or incomplete sentences instead of guessing', () => {
  const missingAmount = parseTransactionSpeech('Ramesh la udhari dili.', KNOWN_CUSTOMERS);
  assert.equal(missingAmount.isValid, false);
  assert.equal(missingAmount.needsClarification, true);
  assert.ok(missingAmount.missingFields.includes('amount'));

  const missingCustomer = parseTransactionSpeech('500 rupees on credit today.', KNOWN_CUSTOMERS);
  assert.equal(missingCustomer.isValid, false);
  assert.equal(missingCustomer.needsClarification, true);
  assert.ok(missingCustomer.missingFields.includes('customerName'));

  const ambiguousType = parseTransactionSpeech('Ramesh 500', KNOWN_CUSTOMERS);
  assert.equal(ambiguousType.isValid, false);
  assert.equal(ambiguousType.needsClarification, true);
});

test('flags unknown customer instead of silently matching', () => {
  const unknown = parseTransactionSpeech('Vikram la 450 rupayanchi udhari dili.', KNOWN_CUSTOMERS);
  assert.equal(unknown.isValid, false);
  assert.equal(unknown.customerName, 'Vikram');
  assert.equal(unknown.customerMatched, false);
  assert.equal(unknown.needsClarification, true);

  const unknownDevanagari = parseTransactionSpeech('विक्रमला ५०० रुपये दिले.', KNOWN_CUSTOMERS);
  assert.equal(unknownDevanagari.customerName, 'Vikram');
  assert.equal(unknownDevanagari.amount, 500);
  assert.equal(unknownDevanagari.type, 'credit_sale');
  assert.equal(unknownDevanagari.customerMatched, false);
});

test('parses spoken Marathi/Hindi number words and Devanagari payment cues', () => {
  const marathiWords = parseTransactionSpeech('रमेशला पाचशे रुपये उधारीवर दिले.', KNOWN_CUSTOMERS);
  assert.equal(marathiWords.isValid, true);
  assert.equal(marathiWords.customerName, 'Ramesh');
  assert.equal(marathiWords.amount, 500);
  assert.equal(marathiWords.type, 'credit_sale');

  const hindiPayment = parseTransactionSpeech('राहुल ने १००० रुपये दिए।', KNOWN_CUSTOMERS);
  assert.equal(hindiPayment.isValid, true);
  assert.equal(hindiPayment.customerName, 'Rahul');
  assert.equal(hindiPayment.amount, 1000);
  assert.equal(hindiPayment.type, 'payment_received');
});

test('parses all hackathon audit realistic Marathi, Hindi, and English cases', () => {
  const receivedAmit = parseTransactionSpeech('Received 300 rupees from Amit.', KNOWN_CUSTOMERS);
  assert.equal(receivedAmit.isValid, true);
  assert.equal(receivedAmit.customerName, 'Amit');
  assert.equal(receivedAmit.amount, 300);
  assert.equal(receivedAmit.type, 'payment_received');

  const rahulHindi = parseTransactionSpeech('राहुल से 200 रुपये मिले।', KNOWN_CUSTOMERS);
  assert.equal(rahulHindi.isValid, true);
  assert.equal(rahulHindi.customerName, 'Rahul');
  assert.equal(rahulHindi.amount, 200);
  assert.equal(rahulHindi.type, 'payment_received');

  const shopExpense = parseTransactionSpeech('आज दुकान का खर्च 150 रुपये हुआ।', KNOWN_CUSTOMERS);
  assert.equal(shopExpense.isValid, true);
  assert.equal(shopExpense.type, 'expense');
  assert.equal(shopExpense.amount, 150);
  assert.equal(shopExpense.customerName, null);

  const electricityExpense = parseTransactionSpeech(
    'Paid 200 rupees for electricity bill.',
    KNOWN_CUSTOMERS
  );
  assert.equal(electricityExpense.isValid, true);
  assert.equal(electricityExpense.type, 'expense');
  assert.equal(electricityExpense.amount, 200);
  assert.equal(electricityExpense.customerName, null);

  const hindiBillExpense = parseTransactionSpeech('200 रुपये बिजली बिल दिया।', KNOWN_CUSTOMERS);
  assert.equal(hindiBillExpense.isValid, true);
  assert.equal(hindiBillExpense.type, 'expense');
  assert.equal(hindiBillExpense.amount, 200);

  const sureshCredit = parseTransactionSpeech(
    'Sold goods worth 750 rupees to Suresh on credit.',
    KNOWN_CUSTOMERS
  );
  assert.equal(sureshCredit.isValid, true);
  assert.equal(sureshCredit.customerName, 'Suresh');
  assert.equal(sureshCredit.amount, 750);
  assert.equal(sureshCredit.type, 'credit_sale');

  const cashSale = parseTransactionSpeech('Sold goods worth 400 rupees.', KNOWN_CUSTOMERS);
  assert.equal(cashSale.isValid, true);
  assert.equal(cashSale.type, 'sale');
  assert.equal(cashSale.amount, 400);

  const hindiSale = parseTransactionSpeech('आज 300 रुपये की बिक्री हुई।', KNOWN_CUSTOMERS);
  assert.equal(hindiSale.isValid, true);
  assert.equal(hindiSale.type, 'sale');
  assert.equal(hindiSale.amount, 300);

  const unknownStopwordSkip = parseTransactionSpeech(
    'Gave goods to Anil worth 300 on credit.',
    KNOWN_CUSTOMERS
  );
  assert.equal(unknownStopwordSkip.customerName, 'Anil');
  assert.equal(unknownStopwordSkip.type, 'credit_sale');
  assert.equal(unknownStopwordSkip.amount, 300);
  assert.equal(unknownStopwordSkip.customerMatched, false);

  const rameshPaidBill = parseTransactionSpeech(
    'Ramesh paid 500 rupees for old bill.',
    KNOWN_CUSTOMERS
  );
  assert.equal(rameshPaidBill.isValid, true);
  assert.equal(rameshPaidBill.customerName, 'Ramesh');
  assert.equal(rameshPaidBill.type, 'payment_received');
  assert.equal(rameshPaidBill.amount, 500);
});
