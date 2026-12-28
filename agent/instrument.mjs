// Loaded before anything else (node --import), so the OpenAI client is patched
// and every model call becomes a gen_ai.chat span without extra code.
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.SENTRY_ENVIRONMENT || 'laptop',
  release: process.env.SENTRY_RELEASE || 'fifteen-notes@first',
  tracesSampleRate: 1.0,
});
