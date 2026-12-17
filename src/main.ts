import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { buildCorsOptions } from './common/cors/cors.config.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('My Backend API')
    .setDescription(
      [
        'Authentication and application API documentation.',
        'After `/auth/login`, the access token is applied automatically in Swagger UI.',
        '',
        '## Real-time chat (Socket.IO)',
        '',
        'Chat messaging uses **Socket.IO**, not REST. See the **`chat-socket`** tag',
        '(`GET /chat/socket/info`) for the full connect / emit / listen contract.',
        '',
        '- Connect: `io(BASE_URL, { auth: { token: access_token }, transports: [\'websocket\'] })`',
        '- Client → server event: `send_message` `{ receiverId, content }`',
        '- Server → client events: `new_message`, `error`',
        '- HTML tester: `/chat-test`',
        '',
        'Related REST under the **`chat`** tag: inbox, messages, find-or-create conversation.',
        '',
        '## CSRF',
        '',
        'POST/PUT/PATCH/DELETE requests **without** `Authorization: Bearer` must send',
        '`X-CSRF-Token` (get one from `GET /csrf/token`). Swagger UI adds it automatically.',
      ].join('\n'),
    )
    .setVersion('1.0')
    .addTag('chat-socket', 'Socket.IO real-time chat protocol (docs reference)')
    .addTag('chat', 'Chat REST: conversations & messages')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'Auto-filled after login. You can also paste an access_token manually.',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      docExpansion: 'none',
      persistAuthorization: true,
    },
    // Functions in swaggerOptions are stripped by JSON serialization,
    // so auto-auth is done via injected browser JS instead.
    customJsStr: `
(function () {
  function applyToken(token) {
    if (!token || !window.ui) return;
    try {
      window.ui.preauthorizeApiKey('access-token', token);
      console.log('[Swagger] access-token applied from auth response');
    } catch (err) {
      console.warn('[Swagger] Failed to apply access-token', err);
    }
  }

  var csrfToken = null;
  var UNSAFE = ['POST', 'PUT', 'PATCH', 'DELETE'];

  function hookFetch() {
    const originalFetch = window.fetch.bind(window);

    async function getCsrfToken() {
      if (csrfToken) return csrfToken;
      const res = await originalFetch('/csrf/token', { credentials: 'same-origin' });
      csrfToken = (await res.json()).csrfToken;
      return csrfToken;
    }

    window.fetch = async function (...args) {
      try {
        const init = args[1] || {};
        const method = String(init.method || 'GET').toUpperCase();
        if (UNSAFE.includes(method)) {
          const headers = new Headers(init.headers || {});
          headers.set('X-CSRF-Token', await getCsrfToken());
          args[1] = Object.assign({}, init, { headers: headers });
        }
      } catch (err) {
        console.warn('[Swagger] Failed to attach CSRF token', err);
      }
      const response = await originalFetch(...args);
      if (response.status === 403) csrfToken = null; // refetch on next call
      try {
        const requestUrl =
          typeof args[0] === 'string'
            ? args[0]
            : args[0] && args[0].url
              ? args[0].url
              : '';
        if (requestUrl.includes('/auth/login')) {
          const data = await response.clone().json();
          const token = data && data.session && data.session.access_token;
          applyToken(token);
        }
      } catch (_) {
        // ignore non-JSON / parse errors
      }
      return response;
    };
  }

  function waitForUi(attempt) {
    if (window.ui) {
      hookFetch();
      return;
    }
    if (attempt > 50) return;
    setTimeout(function () {
      waitForUi(attempt + 1);
    }, 200);
  }

  waitForUi(0);
})();
`,
  });

  app.enableCors(buildCorsOptions());

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Swagger docs: http://localhost:${port}/api/docs`);
}
await bootstrap();
