import { Body, Controller, INestApplication, Post } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { buildCorsOptions } from '../cors/cors.config.js';
import { CsrfModule } from './csrf.module.js';
import { SkipCsrf } from './skip-csrf.decorator.js';

@Controller('demo')
class DemoController {
  @Post()
  create(@Body() body: unknown) {
    return { ok: true, body };
  }

  @Post('webhook')
  @SkipCsrf()
  webhook() {
    return { ok: true };
  }
}

describe('CSRF + CORS', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.JWT_SECRET ??= 'test-secret';
    const moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), CsrfModule],
      controllers: [DemoController],
    }).compile();
    app = moduleRef.createNestApplication();
    app.enableCors(buildCorsOptions('*'));
    await app.init();
  });

  afterAll(() => app.close());

  it('blocks unsafe requests without a token', async () => {
    await request(app.getHttpServer()).post('/demo').send({ a: 1 }).expect(403);
    await request(app.getHttpServer())
      .post('/demo')
      .set('X-CSRF-Token', 'forged.123.abc')
      .expect(403);
  });

  it('allows requests with a valid token from GET /csrf/token', async () => {
    const res = await request(app.getHttpServer()).get('/csrf/token').expect(200);
    expect(res.headers['set-cookie'][0]).toMatch(/csrf_token=.*HttpOnly.*SameSite=Strict/);
    await request(app.getHttpServer())
      .post('/demo')
      .set('X-CSRF-Token', res.body.csrfToken)
      .expect(201);
  });

  it('rejects when cookie and header disagree (double-submit)', async () => {
    const a = await request(app.getHttpServer()).get('/csrf/token');
    const b = await request(app.getHttpServer()).get('/csrf/token');
    await request(app.getHttpServer())
      .post('/demo')
      .set('Cookie', `csrf_token=${encodeURIComponent(a.body.csrfToken)}`)
      .set('X-CSRF-Token', b.body.csrfToken)
      .expect(403);
  });

  it('skips Bearer-authenticated requests and @SkipCsrf routes', async () => {
    await request(app.getHttpServer()).post('/demo').set('Authorization', 'Bearer xyz').expect(201);
    await request(app.getHttpServer()).post('/demo/webhook').expect(201);
  });

  it('CORS allows any origin, including preflight with X-CSRF-Token', async () => {
    const pre = await request(app.getHttpServer())
      .options('/demo')
      .set('Origin', 'https://any-site.example')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,x-csrf-token,authorization')
      .expect(204);
    expect(pre.headers['access-control-allow-origin']).toBe('*');
    expect(pre.headers['access-control-allow-headers']).toMatch(/X-CSRF-Token/);
  });

  it('CORS config can be locked down to specific origins', () => {
    expect(buildCorsOptions('https://a.com, https://b.com')).toMatchObject({
      origin: ['https://a.com', 'https://b.com'],
      credentials: true,
    });
  });
});
