import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'tldts';
import { findLookalike, skeleton } from '../extension/lib/lookalike.ts';
import { toUnicode } from '../extension/lib/punycode.ts';

function check(host: string, wellKnown: string[] = []) {
  const p = parse(host);
  return findLookalike({
    host,
    registrable: p.domain!,
    suffix: p.publicSuffix!,
    isWellKnown: wellKnown.includes(p.domain!),
  });
}

test('punycode decodes to Unicode', () => {
  assert.equal(toUnicode('xn--pple-43d.com'), 'аpple.com'); // Cyrillic а
  assert.equal(toUnicode('xn--mnchen-3ya.de'), 'münchen.de');
});

test('skeleton folds look-alike letters', () => {
  assert.equal(skeleton('paypa1'), skeleton('paypal'));
  assert.equal(skeleton('rnicrosoft'), skeleton('microsoft'));
  assert.equal(skeleton('g00gle'), skeleton('google'));
});

test('flags disguised brand names', () => {
  assert.deepEqual(check('paypa1.com'), { brand: 'PayPal', kind: 'similar' });
  assert.deepEqual(check('rnicrosoft.com'), { brand: 'Microsoft', kind: 'similar' });
  assert.deepEqual(check('xn--pple-43d.com'), { brand: 'Apple', kind: 'similar' });
  assert.deepEqual(check('amazom.com'), { brand: 'Amazon', kind: 'similar' });
});

test('flags brand names used as a word in the address', () => {
  assert.deepEqual(check('paypal.com.secure-login.top'), { brand: 'PayPal', kind: 'uses-name' });
  assert.deepEqual(check('netflix-billing.com'), { brand: 'Netflix', kind: 'uses-name' });
  assert.deepEqual(check('apple-id-verify.net'), { brand: 'Apple', kind: 'uses-name' });
});

test('leaves official and ordinary sites alone', () => {
  assert.equal(check('www.paypal.com'), null);
  assert.equal(check('signin.aws.amazon.com', ['amazon.com']), null);
  assert.equal(check('cooking.com'), null); // one letter from "booking", but booking isn't distinctive
  assert.equal(check('apple-pie-recipes.com'), null); // common word, no lure word
  assert.equal(check('chase-the-sun.co.uk'), null);
  assert.equal(check('wikipedia.org'), null);
});
