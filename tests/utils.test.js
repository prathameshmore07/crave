import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatPrice } from '../src/utils/formatPrice.js';
import { formatTime } from '../src/utils/formatTime.js';
import { getRatingColor } from '../src/utils/getRatingColor.js';
import { getSpiceLabel } from '../src/utils/getSpiceLabel.js';
import { getUserStorageKey, getUserItem, getUserJsonItem } from '../src/utils/storage.js';
import { getNutritionData } from '../src/utils/nutrition.js';
import {
  validateCardNumber,
  validateCardExpiry,
  validateCardCVV,
  validateCardHolder,
  validateUPIId,
  validateAllCardFields,
  formatCardNumber,
  formatExpiry,
  formatCVV,
  maskCardNumber
} from '../src/utils/paymentValidation.js';
import { offers } from '../src/data/offers.js';

describe('formatPrice', () => {
  it('formats standard positive numbers correctly with Indian number formatting', () => {
    assert.equal(formatPrice(100), 'Rs 100');
    assert.equal(formatPrice(1000), 'Rs 1,000');
    assert.equal(formatPrice(100000), 'Rs 1,00,000');
  });

  it('rounds decimal prices', () => {
    assert.equal(formatPrice(99.6), 'Rs 100');
    assert.equal(formatPrice(99.4), 'Rs 99');
  });

  it('handles null, undefined, and NaN safely', () => {
    assert.equal(formatPrice(null), 'Rs 0');
    assert.equal(formatPrice(undefined), 'Rs 0');
    assert.equal(formatPrice(NaN), 'Rs 0');
    assert.equal(formatPrice('abc'), 'Rs 0');
  });
});

describe('formatTime', () => {
  it('formats numeric minutes', () => {
    assert.equal(formatTime(25), '25 min');
    assert.equal(formatTime('35'), '35 min');
  });

  it('avoids duplicate min/mins suffix', () => {
    assert.equal(formatTime('25 min'), '25 min');
    assert.equal(formatTime('30-40 mins'), '30-40 mins');
  });

  it('provides default fallback when falsy', () => {
    assert.equal(formatTime(null), '30 min');
    assert.equal(formatTime(undefined), '30 min');
  });
});

describe('getRatingColor', () => {
  it('returns appropriate color class based on threshold', () => {
    assert.match(getRatingColor(4.8), /bg-\[#267E3E\]/);
    assert.match(getRatingColor(4.2), /bg-\[#1BA672\]/);
    assert.match(getRatingColor(3.5), /bg-\[#F5A623\]/);
    assert.match(getRatingColor(2.5), /bg-\[#E23744\]/);
  });
});

describe('getNutritionData', () => {
  it('returns custom calories if already present on dish', () => {
    const dish = { name: 'Custom Salad', calories: 200, protein: '10g', carbs: '20g' };
    const data = getNutritionData(dish);
    assert.equal(data.calories, 200);
    assert.equal(data.protein, '10g');
    assert.equal(data.carbs, '20g');
  });

  it('computes realistic macros for biryani / rice dishes', () => {
    const data = getNutritionData({ name: 'Chicken Dum Biryani' });
    assert.ok(data.calories > 300);
    assert.ok(data.protein.endsWith('g'));
    assert.ok(data.carbs.endsWith('g'));
  });

  it('computes realistic macros for salads and healthy bowls', () => {
    const data = getNutritionData({ name: 'Sprouts Healthy Salad' });
    assert.ok(data.calories <= 250);
  });

  it('returns null on falsy input', () => {
    assert.equal(getNutritionData(null), null);
    assert.equal(getNutritionData(undefined), null);
  });
});

describe('paymentValidation', () => {
  it('validates 16-digit cards using Luhn algorithm', () => {
    // Valid sample Visa test card: 4532 0151 1283 0366
    const validCard = '4532 0151 1283 0366';
    assert.equal(validateCardNumber(validCard).valid, true);

    // Invalid Luhn
    const invalidCard = '4532 0151 1283 0367';
    assert.equal(validateCardNumber(invalidCard).valid, false);

    // Invalid length
    assert.equal(validateCardNumber('12345').valid, false);
    assert.equal(validateCardNumber('').valid, false);
  });

  it('validates card expiry dates', () => {
    assert.equal(validateCardExpiry('').valid, false);
    assert.equal(validateCardExpiry('13/28').valid, false); // invalid month
    assert.equal(validateCardExpiry('00/28').valid, false); // invalid month
    assert.equal(validateCardExpiry('12/20').valid, false); // expired
    assert.equal(validateCardExpiry('12/35').valid, true);  // future valid
  });

  it('validates 3-digit and 4-digit CVVs', () => {
    assert.equal(validateCardCVV('123').valid, true);
    assert.equal(validateCardCVV('1234').valid, true);
    assert.equal(validateCardCVV('12').valid, false);
    assert.equal(validateCardCVV('12345').valid, false);
    assert.equal(validateCardCVV('abc').valid, false);
  });

  it('validates cardholder name', () => {
    assert.equal(validateCardHolder('Prince Singh').valid, true);
    assert.equal(validateCardHolder('').valid, false);
    assert.equal(validateCardHolder('AB').valid, false);
    assert.equal(validateCardHolder('User 123').valid, false);
  });

  it('validates UPI ID format', () => {
    assert.equal(validateUPIId('prince@okaxis').valid, true);
    assert.equal(validateUPIId('user.name-123@paytm').valid, true);
    assert.equal(validateUPIId('student@sbi').valid, true);
    assert.equal(validateUPIId('invalid-upi').valid, false);
    assert.equal(validateUPIId('@bank').valid, false);
  });

  it('masks card number cleanly', () => {
    assert.equal(maskCardNumber('4532015112830366'), '**** **** **** 0366');
    assert.equal(maskCardNumber('123'), '123');
  });

  it('formats card fields correctly', () => {
    assert.equal(formatCardNumber('1234567812345678'), '1234 5678 1234 5678');
    assert.equal(formatExpiry('1228'), '12/28');
    assert.equal(formatCVV('12345'), '1234');
  });
});

describe('offers coupon metadata', () => {
  it('all percentage offers specify a valid percentage discount', () => {
    for (const offer of offers) {
      if (offer.type === 'percentage') {
        assert.ok(typeof offer.percentage === 'number' && offer.percentage > 0, `Offer ${offer.code} missing percentage`);
        assert.ok(offer.percentage <= 100, `Offer ${offer.code} percentage too high`);
      }
      assert.ok(offer.minOrder > 0, `Offer ${offer.code} minOrder must be positive`);
      assert.ok(offer.maxDiscount > 0, `Offer ${offer.code} maxDiscount must be positive`);
    }
  });
});

describe('getSpiceLabel', () => {
  it('returns correct label for valid levels and empty string otherwise', () => {
    assert.equal(getSpiceLabel(1), '🌶️ Mild');
    assert.equal(getSpiceLabel(2), '🌶️🌶️ Medium');
    assert.equal(getSpiceLabel(3), '🌶️🌶️🌶️ Hot & Spicy');
    assert.equal(getSpiceLabel(0), '');
    assert.equal(getSpiceLabel(null), '');
  });
});

describe('storage utility safety', () => {
  it('falls back safely when localStorage is unavailable', () => {
    assert.equal(getUserStorageKey('cart'), 'cart_usr_guest');
    assert.equal(getUserItem('cart', 'empty'), 'empty');
    assert.deepEqual(getUserJsonItem('cart', []), []);
  });
});
