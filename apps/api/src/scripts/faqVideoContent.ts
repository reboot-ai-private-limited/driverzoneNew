import type { FaqSeedEntry } from './faqContent.js';

/** The how-to videos from Driver Zone's YouTube channel. Consumed only by `seedVideoFaqs.ts`. */

export interface VideoFaqEntry extends FaqSeedEntry {
  videoId: string;
}

/** `title` is the video's own title on YouTube, so that searching for it finds it. */
function video(
  audience: 'CUSTOMER' | 'DRIVER',
  question: string,
  videoId: string,
  title: string,
): VideoFaqEntry {
  // The search wording comes first: app builds without tappable links show the address as text.
  const answer = `Open YouTube, search for "${title}" and watch the video from the Driver Zone channel.

Link: https://youtu.be/${videoId}`;
  return { audience, question, videoId, answer };
}

/** In display order: each app shows its own entries, top to bottom, as listed here. */
export const VIDEO_FAQS: VideoFaqEntry[] = [
  video(
    'CUSTOMER',
    'Video: How do I book a ride?',
    'fJNgd7CUPqk',
    'How to Book a Ride using Driver Zone Customer App',
  ),
  video(
    'CUSTOMER',
    'Video: How does profile credit work?',
    'fw7DM07yqvA',
    'Customer App Profile Credit (Driver Zone Customer App)',
  ),
  video(
    'DRIVER',
    'Video: How do I install the driver app?',
    'XEg0IZxbcMM',
    'How to Install Driver App For Driver Zone',
  ),
  video(
    'DRIVER',
    'Video: How do I register as a driver?',
    'BckYd6Houlg',
    'Driver App Registration Process For Driver Zone',
  ),
  video(
    'DRIVER',
    'Video: Registration part 2 - allowing permissions',
    '5gn8i5k_34A',
    'Driver App Registration Part II with Permission Allow',
  ),
  video(
    'DRIVER',
    'Video: How do I accept a ride, start a trip, check earnings and rate the customer?',
    'UOcm4GvLs4g',
    'Driver App How to Accept Ride, Check Earnings Start Trip & Rate Customer',
  ),
];

/**
 * The videos not yet linked from any FAQ. Matched on the video id rather than the question, so a
 * rerun after an admin has reworded an entry does not add it a second time.
 */
export function missingVideoFaqs(existing: readonly { answer: string }[]): VideoFaqEntry[] {
  return VIDEO_FAQS.filter((entry) => !existing.some((faq) => faq.answer.includes(entry.videoId)));
}
