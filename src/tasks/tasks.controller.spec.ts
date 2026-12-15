import { INestApplication, ValidationPipe, type ExecutionContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';
import { TaskOwnerGuard } from './guards/task-owner.guard.js';

// Fake auth: the "x-test-user" header decides who is logged in.
const fakeAuthGuard = {
  canActivate: (ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest();
    req.user = { id: req.headers['x-test-user'] ?? 'alice', isAdmin: false };
    return true;
  },
};

describe('TasksController (lifecycle demo)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [TasksService, TaskOwnerGuard],
    })
      .overrideGuard(AuthGuard)
      .useValue(fakeAuthGuard)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(() => app.close());

  it('runs full CRUD with envelope, pipes and owner guard', async () => {
    const server = app.getHttpServer();

    // ValidationPipe rejects bad body
    await request(server).post('/tasks').send({ title: '' }).expect(400);
    await request(server).post('/tasks').send({ title: 'x', hacker: 1 }).expect(400);

    // Create -> wrapped by TransformResponseInterceptor
    const created = await request(server)
      .post('/tasks')
      .send({ title: 'Learn lifecycle' })
      .expect(201);
    expect(created.body.success).toBe(true);
    const id = created.body.data.id;
    expect(created.body.data).toMatchObject({ title: 'Learn lifecycle', status: 'todo', ownerId: 'alice' });

    // ParseUUIDPipe
    await request(server).get('/tasks/not-a-uuid').expect(400);
    await request(server).get(`/tasks/${id}`).expect(200);

    // Custom ParseTaskStatusPipe (normalizes " TODO ")
    const list = await request(server).get('/tasks').query({ status: ' TODO ' }).expect(200);
    expect(list.body.data).toHaveLength(1);
    await request(server).get('/tasks').query({ status: 'nope' }).expect(400);

    // TaskOwnerGuard: bob can't touch alice's task
    await request(server).patch(`/tasks/${id}`).set('x-test-user', 'bob').send({ status: 'done' }).expect(403);
    const upd = await request(server).patch(`/tasks/${id}`).send({ status: 'done' }).expect(200);
    expect(upd.body.data.status).toBe('done');

    await request(server).delete(`/tasks/${id}`).set('x-test-user', 'bob').expect(403);
    await request(server).delete(`/tasks/${id}`).expect(200);
    await request(server).get(`/tasks/${id}`).expect(404);
  });
});
