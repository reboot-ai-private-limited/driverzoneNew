import type { FaqSeedEntry } from './faqContent.js';

/** The how-to videos from Driver Zone's YouTube channel. Consumed only by `seedVideoFaqs.ts`. */

export interface VideoFaqEntry extends FaqSeedEntry {
  videoId: string;
}

function video(audience: 'CUSTOMER' | 'DRIVER', question: string, videoId: string): VideoFaqEntry {
  return { audience, question, videoId, answer: `Watch this video:\nhttps://youtu.be/${videoId}` };
}

/** In display order: each app shows its own entries, top to bottom, as listed here. */
export const VIDEO_FAQS: VideoFaqEntry[] = [
  video('CUSTOMER', 'Video: How do I book a ride?', 'fJNgd7CUPqk'),
  video('CUSTOMER', 'Video: How does profile credit work?', 'fw7DM07yqvA'),
  video('DRIVER', 'Video: How do I install the driver app?', 'XEg0IZxbcMM'),
  video('DRIVER', 'Video: How do I register as a driver?', 'BckYd6Houlg'),
  video('DRIVER', 'Video: Registration part 2 - allowing permissions', '5gn8i5k_34A'),
  video(
    'DRIVER',
    'Video: How do I accept a ride, start a trip, check earnings and rate the customer?',
    'UOcm4GvLs4g',
  ),
];

/**
 * The videos not yet linked from any FAQ. Matched on the video id rather than the question, so a
 * rerun after an admin has reworded an entry does not add it a second time.
 */
export function missingVideoFaqs(existing: readonly { answer: string }[]): VideoFaqEntry[] {
  return VIDEO_FAQS.filter((entry) => !existing.some((faq) => faq.answer.includes(entry.videoId)));
}
