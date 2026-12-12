import { describe, expect, it } from 'vitest';
import { VIDEO_FAQS, missingVideoFaqs } from '../src/scripts/faqVideoContent.js';
import { replaceFaqsSchema } from '../src/modules/faq/interface/faq.validation.js';

describe('video FAQ seed content', () => {
  it('passes the same validation an admin save does', () => {
    const faqs = VIDEO_FAQS.map(({ question, answer, audience }) => ({
      question,
      answer,
      audience,
      is_published: true,
    }));
    expect(replaceFaqsSchema.safeParse({ faqs }).success).toBe(true);
  });

  it('adds everything to a list that has none of the videos', () => {
    expect(missingVideoFaqs([{ answer: 'Phone: 123' }])).toEqual(VIDEO_FAQS);
  });

  it('skips a video already linked from any answer, however it has been reworded', () => {
    const [first, ...rest] = VIDEO_FAQS;
    const edited = { answer: `Edited by an admin https://youtu.be/${first!.videoId}?si=abc` };
    expect(missingVideoFaqs([edited])).toEqual(rest);
  });

  it('adds nothing on a rerun', () => {
    expect(missingVideoFaqs(VIDEO_FAQS)).toEqual([]);
  });
});
