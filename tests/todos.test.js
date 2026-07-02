// Use an isolated in-memory database so tests never touch the real todos.db.
// This must be set before the app (and therefore the db module) is required.
process.env.DB_PATH = ':memory:';

const request = require('supertest');
const app = require('../app');
const db = require('../db/db');

// Start each test from a clean table so tests do not depend on each other.
beforeEach(() => {
  db.exec('DELETE FROM todos');
});

afterAll(() => {
  db.close();
});

// Helper to create a todo and return the response body.
const createTodo = (body) => request(app).post('/api/todos').send(body);

describe('GET /api/todos', () => {
  it('returns 200 and an empty array when there are no todos', async () => {
    const res = await request(app).get('/api/todos');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns all created todos', async () => {
    await createTodo({ title: 'First' });
    await createTodo({ title: 'Second' });

    const res = await request(app).get('/api/todos');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((t) => t.title)).toEqual(['First', 'Second']);
  });
});

describe('POST /api/todos', () => {
  it('creates a todo and returns 201 with the created resource', async () => {
    const res = await createTodo({
      title: 'Write tests',
      description: 'cover the API',
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Write tests',
      description: 'cover the API',
      completed: false,
    });
    expect(res.body.id).toBeDefined();
    expect(res.body.createdAt).toBeDefined();
  });

  it('defaults completed to false and description to an empty string', async () => {
    const res = await createTodo({ title: 'Only a title' });

    expect(res.status).toBe(201);
    expect(res.body.completed).toBe(false);
    expect(res.body.description).toBe('');
  });

  it('rejects an empty title with 400 and a validation message', async () => {
    const res = await createTodo({ title: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('rejects a missing title with 400', async () => {
    const res = await createTodo({ description: 'no title here' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });
});

describe('GET /api/todos/:id', () => {
  it('returns a single todo when it exists', async () => {
    const created = await createTodo({ title: 'Find me' });

    const res = await request(app).get(`/api/todos/${created.body.id}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
    expect(res.body.title).toBe('Find me');
  });

  it('returns 404 for an id that does not exist', async () => {
    const res = await request(app).get('/api/todos/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});

describe('PUT /api/todos/:id', () => {
  it('updates the title and description of an existing todo', async () => {
    const created = await createTodo({ title: 'Old title' });

    const res = await request(app)
      .put(`/api/todos/${created.body.id}`)
      .send({ title: 'New title', description: 'updated' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('New title');
    expect(res.body.description).toBe('updated');
  });

  it('marks a todo as completed', async () => {
    const created = await createTodo({ title: 'Complete me' });

    const res = await request(app)
      .put(`/api/todos/${created.body.id}`)
      .send({ completed: true });

    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  it('returns 404 when updating a todo that does not exist', async () => {
    const res = await request(app)
      .put('/api/todos/does-not-exist')
      .send({ title: 'nope' });

    expect(res.status).toBe(404);
  });
});

describe('error handling', () => {
  it('returns 404 with a message for an unknown route', async () => {
    const res = await request(app).get('/api/unknown');

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/route not found/i);
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/todos')
      .set('Content-Type', 'application/json')
      .send('{"title": '); // deliberately invalid JSON

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid json/i);
  });
});

describe('DELETE /api/todos/:id', () => {
  it('deletes an existing todo and returns a success message', async () => {
    const created = await createTodo({ title: 'Delete me' });

    const res = await request(app).delete(`/api/todos/${created.body.id}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/deleted successfully/i);

    // Confirm it is really gone.
    const followUp = await request(app).get(`/api/todos/${created.body.id}`);
    expect(followUp.status).toBe(404);
  });

  it('returns 404 when deleting a todo that does not exist', async () => {
    const res = await request(app).delete('/api/todos/does-not-exist');

    expect(res.status).toBe(404);
  });
});
