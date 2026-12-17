import { SetMetadata } from '@nestjs/common';

export const SKIP_CSRF_KEY = 'skipCsrf';

/** Opt a controller or route out of CSRF checks (e.g. webhooks from other servers). */
export const SkipCsrf = () => SetMetadata(SKIP_CSRF_KEY, true);
