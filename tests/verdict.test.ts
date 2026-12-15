import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HostFacts, PageSignals } from '../extension/lib/types.ts';
import { decide } from '../extension/lib/verdict.ts';

const base: HostFacts = {
  host: 'example.org',
  registrable: 'example.org',
  isIp: false,
  isPrivate: false,
  isWellKnown: false,
  lookalike: null,
  ageDays: 4000,
  listings: [],
  listsChecked: true,
};
const facts = (f: Partial<HostFacts>): HostFacts => ({ ...base, ...f });
const noSignals: PageSignals = { hasPasswordField: false, hasCardField: false, aiPhrases: 0 };

test('clean, old site is fine and says why', () => {
  const v = decide(base);
  assert.equal(v.level, 'ok');
  assert.deepEqual(v.reasons.map((r) => r.key), ['reason_no_listing', 'reason_age_years']);
});

test('Safe Browsing listing alone is Danger', () => {
  const v = decide(facts({ listings: [{ source: 'safebrowsing', category: 'phishing' }] }));
  assert.equal(v.level, 'danger');
  assert.equal(v.reasons[0]!.key, 'reason_listed_phishing');
});

test('one community phishing feed is Be careful; two are Danger', () => {
  assert.equal(decide(facts({ listings: [{ source: 'openphish', category: 'phishing' }] })).level, 'warn');
  const two = decide(
    facts({
      listings: [
        { source: 'openphish', category: 'phishing' },
        { source: 'phishtank', category: 'phishing' },
      ],
    }),
  );
  assert.equal(two.level, 'danger');
  assert.equal(two.reasons[0]!.key, 'reason_listed_phishing_many');
  assert.deepEqual(two.reasons[0]!.params, ['2']);
});

test('a brand-new domain is Be careful, never Danger on its own', () => {
  const v = decide(facts({ ageDays: 3 }));
  assert.equal(v.level, 'warn');
  assert.deepEqual(v.reasons[0]!, { key: 'reason_new_domain', params: ['3'], level: 'warn' });
});

test('banner only when a risky page asks for a password or card', () => {
  assert.equal(decide(facts({ ageDays: 3 }), noSignals).banner, false);
  const v = decide(facts({ ageDays: 3 }), { ...noSignals, hasPasswordField: true });
  assert.equal(v.banner, true);
  assert.ok(v.reasons.some((r) => r.key === 'reason_password_on_risky'));
  assert.equal(decide(base, { ...noSignals, hasPasswordField: true }).banner, false);
});

test('AI leftovers are a heads-up, not a warning', () => {
  const v = decide(base, { ...noSignals, aiPhrases: 2 });
  assert.equal(v.level, 'info');
  assert.equal(v.reasons[0]!.key, 'reason_ai_phrases');
});

test('look-alike names are Be careful', () => {
  const v = decide(facts({ lookalike: { brand: 'PayPal', kind: 'similar' } }));
  assert.equal(v.level, 'warn');
  assert.deepEqual(v.reasons[0]!.params, ['PayPal']);
});

test('says so when the safety lists could not be reached', () => {
  const v = decide(facts({ listsChecked: false }));
  assert.ok(v.reasons.some((r) => r.key === 'reason_lists_unreachable'));
  assert.ok(!v.reasons.some((r) => r.key === 'reason_no_listing'));
});

test('well-known sites are never flagged as new', () => {
  const v = decide(facts({ isWellKnown: true, ageDays: 2 }));
  assert.equal(v.level, 'ok');
  assert.ok(v.reasons.some((r) => r.key === 'reason_well_known'));
});
