import { publishedFor, type FaqItem } from '../../domain/faq.entity.js';
import type { FaqRepositoryPort } from '../../domain/faq.repository.port.js';

/**
 * APPLICATION — what a customer or driver app receives.
 *
 * THE ONLY USE CASE THE AUDIENCE ROUTES CAN REACH, which is what makes "a draft never leaves the
 * building" structural rather than a convention someone has to remember.
 *
 * Each app gets the entries written for its own audience plus those marked for everyone. The apps
 * call their own role prefix, so this is where the split happens and the apps stay unchanged.
 */
export class ListPublishedFaqsUseCase {
  constructor(private readonly repo: FaqRepositoryPort) {}

  async execute(role: 'CUSTOMER' | 'DRIVER'): Promise<FaqItem[]> {
    return publishedFor(await this.repo.findAll(), role);
  }
}
