import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { connectDB, createMemoryMongoServer, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { seedAll } from '../src/scripts/seedHelpers.js';
import { env } from '../src/config/env.js';
import ClickLog from '../src/models/ClickLog.js';

let mongod;
let app;

before(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await createMemoryMongoServer();
  await connectDB(mongod.getUri());
  await seedAll({ quiet: true });
  app = createApp();
});

after(async () => {
  await disconnectDB();
  if (mongod) await mongod.stop();
});

function extractCookies(res) {
  const raw = res.headers['set-cookie'] || [];
  const jar = {};
  for (const line of raw) {
    const [pair] = line.split(';');
    const eq = pair.indexOf('=');
    if (eq > 0) {
      jar[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
    }
  }
  return jar;
}

describe('Haus of Stack API Suite', () => {
  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('Public APIs never leak affiliate destination URLs and /go/:slug logs & 302 redirects', async () => {
    const provRes = await request(app).get('/api/providers?market=us');
    assert.equal(provRes.status, 200);
    const jsonText = JSON.stringify(provRes.body);
    assert.equal(jsonText.includes('https://www.hostinger.com/web-hosting'), false);

    const goRes = await request(app)
      .get('/go/hostinger?market=in&placement=test-suite&offer=Hostinger%20Business')
      .redirects(0);
    assert.equal(goRes.status, 302);
    assert.equal(goRes.headers.location, 'https://www.hostinger.in/web-hosting');

    const log = await ClickLog.findOne({ slug: 'hostinger', placement: 'test-suite' }).lean();
    assert.ok(log);
    assert.equal(log.market, 'in');
    assert.ok(log.ipHash.length > 10);
  });

  it('Generates dynamic /sitemap.xml and /robots.txt', async () => {
    const sitemap = await request(app).get('/sitemap.xml');
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.text, /<urlset/);
    assert.match(sitemap.text, /hostinger-review-2026/);

    const robots = await request(app).get('/robots.txt');
    assert.equal(robots.status, 200);
    assert.match(robots.text, /Disallow: \/admin/);
    assert.match(robots.text, /Sitemap:/);
  });

  it('Admin auth rejects unauthenticated access, enforces CSRF, and supports full Posts CRUD + trash/restore', async () => {
    const unauth = await request(app).get('/api/admin/stats');
    assert.equal(unauth.status, 401);

    const agent = request.agent(app);

    const csrfRes = await agent.get('/api/admin/auth/csrf');
    assert.equal(csrfRes.status, 200);
    const csrfToken = csrfRes.body.data.csrfToken;
    assert.ok(csrfToken);

    const loginRes = await agent.post('/api/admin/auth/login').send({
      email: env.adminEmail,
      password: env.adminPassword,
    });
    assert.equal(loginRes.status, 200);
    const cookies = extractCookies(loginRes);
    const activeCsrf = cookies.hos_csrf_token || csrfToken;

    // Missing CSRF on mutation should fail with 403
    const noCsrfRes = await agent.post('/api/admin/posts').send({
      type: 'blog',
      title: 'Blocked without CSRF',
    });
    assert.equal(noCsrfRes.status, 403);

    // Create post with XSS script tag -> verify sanitized before save
    const createRes = await agent
      .post('/api/admin/posts')
      .set('X-CSRF-Token', activeCsrf)
      .send({
        type: 'guide',
        title: 'Test Setup Guide',
        excerpt: 'Testing CRUD flow',
        contentHtml: '<h2>Step One</h2><p>Hello world</p><script>alert("xss")</script>',
        status: 'published',
      });
    assert.equal(createRes.status, 201);
    const postId = createRes.body.data._id;
    assert.equal(createRes.body.data.contentHtml.includes('<script>'), false);

    // Public GET increments views
    const pubRes = await request(app).get(`/api/posts/${createRes.body.data.slug}`);
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.body.data.views, 1);

    // Update post
    const updateRes = await agent
      .put(`/api/admin/posts/${postId}`)
      .set('X-CSRF-Token', activeCsrf)
      .send({
        type: 'guide',
        title: 'Test Setup Guide Updated',
        slug: createRes.body.data.slug,
        excerpt: 'Updated excerpt',
        contentHtml: '<h2>Updated</h2><p>Clean HTML</p>',
        status: 'published',
      });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.title, 'Test Setup Guide Updated');

    // Soft delete -> trash -> restore -> permanent delete
    const trashRes = await agent
      .delete(`/api/admin/posts/${postId}`)
      .set('X-CSRF-Token', activeCsrf);
    assert.equal(trashRes.status, 200);
    assert.equal(trashRes.body.data.isDeleted, true);

    const restoreRes = await agent
      .post(`/api/admin/posts/${postId}/restore`)
      .set('X-CSRF-Token', activeCsrf);
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.body.data.isDeleted, false);

    const permDelRes = await agent
      .delete(`/api/admin/posts/${postId}?permanent=true`)
      .set('X-CSRF-Token', activeCsrf);
    assert.equal(permDelRes.status, 200);
  });

  it('Admin login locks account after 5 consecutive failed password attempts', async () => {
    const createAdminRes = await request(app).get('/api/admin/auth/csrf');
    assert.equal(createAdminRes.status, 200);

    // First sign in as seeded admin to create a test user for lockout test
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/admin/auth/login').send({
      email: env.adminEmail,
      password: env.adminPassword,
    });
    const csrf = extractCookies(loginRes).hos_csrf_token;

    await agent
      .post('/api/admin/users')
      .set('X-CSRF-Token', csrf)
      .send({
        name: 'Lockout Test Admin',
        email: 'locktest@hausofstack.com',
        password: 'ValidPassword123!',
      });

    for (let i = 0; i < 5; i += 1) {
      const failRes = await request(app).post('/api/admin/auth/login').send({
        email: 'locktest@hausofstack.com',
        password: 'WrongPassword!',
      });
      assert.equal(failRes.status, 401);
    }

    const lockedRes = await request(app).post('/api/admin/auth/login').send({
      email: 'locktest@hausofstack.com',
      password: 'ValidPassword123!',
    });
    assert.equal(lockedRes.status, 423);
  });
});
