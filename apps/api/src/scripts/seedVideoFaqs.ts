import { loadEnv } from '@/config/env.js';
import { connectMongo, disconnectMongo } from '@/shared/db/mongo.js';
import { logger } from '@/shared/logging/logger.js';
import { FaqModel } from '@/modules/faq/infrastructure/faq.model.js';
import { missingVideoFaqs } from '@/scripts/faqVideoContent.js';

/**
 * Adds the how-to video FAQs to the TOP of each app's list, published.
 *
 *   docker compose -f docker-compose.prod.yml run --rm --build seed-video-faqs
 *   docker compose -f docker-compose.prod.yml run --rm --build seed-video-faqs node dist/scripts/seedVideoFaqs.js --dry-run
 *   pnpm --filter @driverzone/api seed:video-faqs      (development)
 *
 * SAFE TO RERUN: a video any FAQ already links to is skipped. Existing entries are only moved
 * down to make room; their text is not touched and nothing is deleted.
 *
 * `--dry-run` prints what it would add and writes nothing.
 */
async function main(): Promise<void> {
  loadEnv();
  const dryRun = process.argv.includes('--dry-run');

  await connectMongo();

  const existing = await FaqModel.find().select('answer').lean().exec();
  const toAdd = missingVideoFaqs(existing);

  if (!dryRun && toAdd.length > 0) {
    // Make room first. `timestamps: false`: moving an entry down is not an edit to it.
    await FaqModel.updateMany({}, { $inc: { sortOrder: toAdd.length } }, { timestamps: false });
    await FaqModel.insertMany(
      toAdd.map(({ question, answer, audience }, index) => ({
        question,
        answer,
        audience,
        sortOrder: index,
        isPublished: true,
      })),
      { ordered: true },
    );
  }

  logger.info(
    { dryRun, added: toAdd.length },
    dryRun ? 'Video FAQ seed dry run — nothing written' : 'Video FAQ seed complete',
  );
  console.log(`\n  ${dryRun ? 'Would add' : 'Added'} ${String(toAdd.length)} video FAQs.`);
  for (const entry of toAdd) console.log(`    [${entry.audience}] ${entry.question}`);
  console.log('');

  await disconnectMongo();
}

main().catch((err: unknown) => {
  logger.fatal({ err: String(err) }, 'Video FAQ seed failed');
  process.exit(1);
});
