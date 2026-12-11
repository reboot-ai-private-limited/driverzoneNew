import { loadEnv } from '@/config/env.js';
import { connectMongo, disconnectMongo } from '@/shared/db/mongo.js';
import { logger } from '@/shared/logging/logger.js';
import { FaqModel } from '@/modules/faq/infrastructure/faq.model.js';
import { FAQ_SEED } from '@/scripts/faqContent.js';

/**
 * Adds the launch FAQs (customer, driver, food & stay, technical) to the database.
 *
 *   docker compose -f docker-compose.prod.yml run --rm seed-faqs
 *   docker compose -f docker-compose.prod.yml run --rm seed-faqs node dist/scripts/seedFaqs.js --dry-run
 *   pnpm --filter @driverzone/api seed:faqs            (development)
 *
 * SAFE TO RERUN, AND SAFE ON A DATABASE THAT ALREADY HAS FAQS. It only ADDS: an entry whose
 * question and audience already exist is skipped, so nothing an admin has since edited is
 * overwritten, and nothing is ever deleted (the admin panel's save replaces the whole list; this
 * does not). New entries go to the END of the list, after whatever is there, published.
 *
 * `--dry-run` prints what it would add and writes nothing.
 *
 * Needs the API build that knows about `audience` (the model field), or entries would be stored
 * without it and every app would see all of them.
 */

const norm = (value: string): string => value.replace(/\s+/g, ' ').trim().toLowerCase();

async function main(): Promise<void> {
  loadEnv();
  const dryRun = process.argv.includes('--dry-run');

  await connectMongo();

  const existing = await FaqModel.find().select('question audience sortOrder').lean().exec();
  const seen = new Set(existing.map((doc) => `${doc.audience ?? 'ALL'}|${norm(doc.question)}`));
  let nextOrder = existing.reduce((max, doc) => Math.max(max, doc.sortOrder), -1) + 1;

  const toAdd = FAQ_SEED.filter((entry) => !seen.has(`${entry.audience}|${norm(entry.question)}`));

  const counts = { CUSTOMER: 0, DRIVER: 0, ALL: 0 };
  for (const entry of toAdd) counts[entry.audience] += 1;

  if (!dryRun && toAdd.length > 0) {
    await FaqModel.insertMany(
      toAdd.map((entry) => ({
        question: entry.question,
        answer: entry.answer,
        audience: entry.audience,
        sortOrder: nextOrder++,
        isPublished: true,
      })),
      { ordered: true },
    );
  }

  logger.info(
    { dryRun, added: toAdd.length, skipped: FAQ_SEED.length - toAdd.length, ...counts },
    dryRun ? 'FAQ seed dry run — nothing written' : 'FAQ seed complete',
  );
  console.log(
    `\n  ${dryRun ? 'Would add' : 'Added'} ${String(toAdd.length)} FAQs ` +
      `(customer ${String(counts.CUSTOMER)}, driver ${String(counts.DRIVER)}, both apps ${String(counts.ALL)}); ` +
      `${String(FAQ_SEED.length - toAdd.length)} already present.\n`,
  );

  await disconnectMongo();
}

main().catch((err: unknown) => {
  logger.fatal({ err: String(err) }, 'FAQ seed failed');
  process.exit(1);
});
