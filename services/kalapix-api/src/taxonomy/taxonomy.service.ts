import { Injectable } from '@nestjs/common';
import { QueuesService } from '../queues/queues.service';
import { QUEUE_FETCH } from '../queues/queues.constants';

const IMPORT_WECOBOX_JOB_ID = 'import-wecobox-taxonomy';

@Injectable()
export class TaxonomyService {
  constructor(private readonly queues: QueuesService) {}

  /**
   * Port of `category_tree.py`'s `import_wecobox_taxonomy` trigger — see
   * kalapix-worker's `fetch` queue, job name 'import-wecobox-taxonomy'.
   * Not site-scoped (the taxonomy is shared across sites), so this is a
   * singleton job — a repeat call while one is in flight just returns the
   * same job instead of double-scraping.
   */
  async enqueueImportWecoboxTaxonomy(): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    const job = await this.queues.getQueue(QUEUE_FETCH).add('import-wecobox-taxonomy', {}, { jobId: IMPORT_WECOBOX_JOB_ID });
    return { ok: true, jobId: job.id, queue: QUEUE_FETCH };
  }
}
