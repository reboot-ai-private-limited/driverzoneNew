import { describe, expect, it } from 'vitest';
import { FAQ_SEED } from '../src/scripts/faqContent.js';
import { replaceFaqsSchema } from '../src/modules/faq/interface/faq.validation.js';

describe('launch FAQ seed content', () => {
  it('passes the same validation an admin save does', () => {
    const body = FAQ_SEED.map((e) => ({
      question: e.question,
      answer: e.answer,
      audience: e.audience,
      is_published: true,
    }));
    expect(replaceFaqsSchema.safeParse({ faqs: body }).success).toBe(true);
  });

  it('has no duplicate question within an audience', () => {
    const keys = FAQ_SEED.map((e) => `${e.audience}|${e.question.toLowerCase()}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('orders customer, then driver, then the shared entries', () => {
    const order = FAQ_SEED.map((e) => e.audience);
    expect(order.lastIndexOf('CUSTOMER')).toBeLessThan(order.indexOf('DRIVER'));
    expect(order.lastIndexOf('DRIVER')).toBeLessThan(order.indexOf('ALL'));
  });
});
