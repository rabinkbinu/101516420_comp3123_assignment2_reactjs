/**
 * Integration tests for the API (Node's built-in test runner + supertest).
 * Requires a running MongoDB. Run with:
 *   MONGODB_URI_TEST=mongodb://localhost:27017/comp3123_assignment2_test npm test
 * The test database is dropped at the start and end of the run.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const TMP_UPLOADS = fs.mkdtempSync(path.join(os.tmpdir(), 'uploads-'));
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/comp3123_assignment2_test';
process.env.JWT_SECRET = 'test_secret_that_is_definitely_longer_than_32_chars';
process.env.CORS_ORIGIN = 'http://localhost:3000';
process.env.AUTH_RATE_LIMIT_MAX = '15';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.UPLOAD_DIR = TMP_UPLOADS;
process.env.LOG_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'logs-'));

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../app');
const { connectDB } = require('../config/db');

// 1x1 transparent PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const BIG_PNG = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024 + 10, 0)]);

const userA = { username: 'user_a', email: 'usera@example.com', password: 'Passw0rd!A' };
const userB = { username: 'user_b', email: 'userb@example.com', password: 'Passw0rd!B' };
const ctx = {};

const employee = (overrides = {}) => ({
  first_name: 'Jane',
  last_name: 'Doe',
  email: 'jane.doe@example.com',
  position: 'Senior Developer',
  salary: 95000,
  date_of_joining: '2023-08-01',
  department: 'Engineering',
  ...overrides,
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });

before(async () => {
  await connectDB(process.env.MONGODB_URI, { retries: 3, delayMs: 1000 });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  fs.rmSync(TMP_UPLOADS, { recursive: true, force: true });
});

test('GET /health reports ok and database connected', async () => {
  const res = await request(app).get('/health').expect(200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.database, 'connected');
  assert.ok(res.headers['x-content-type-options'], 'helmet headers present');
});

test('signup: 201, validation 400, duplicate 409', async () => {
  const a = await request(app).post('/api/v1/user/signup').send(userA).expect(201);
  assert.ok(a.body.user_id);
  assert.equal(a.body.user.password, undefined, 'password never returned');
  await request(app).post('/api/v1/user/signup').send(userB).expect(201);

  const weak = await request(app).post('/api/v1/user/signup')
    .send({ username: 'x', email: 'bad', password: 'short' }).expect(400);
  assert.equal(weak.body.status, false);
  assert.deepEqual(weak.body.errors.map((e) => e.field).sort(), ['email', 'password', 'username']);

  const dup = await request(app).post('/api/v1/user/signup').send(userA).expect(409);
  assert.equal(dup.body.code, 'USER_EXISTS');
});

test('password is stored hashed', async () => {
  const doc = await mongoose.connection.collection('users').findOne({ username: 'user_a' });
  assert.match(doc.password, /^\$2[aby]\$/);
  assert.notEqual(doc.password, userA.password);
});

test('login with username and with email returns JWT; bad credentials 401', async () => {
  const a = await request(app).post('/api/v1/user/login')
    .send({ username: userA.username, password: userA.password }).expect(200);
  assert.ok(a.body.token);
  assert.equal(a.body.user.username, 'user_a');
  ctx.tokenA = a.body.token;

  const b = await request(app).post('/api/v1/user/login')
    .send({ email: userB.email, password: userB.password }).expect(200);
  ctx.tokenB = b.body.token;

  const bad = await request(app).post('/api/v1/user/login')
    .send({ username: userA.username, password: 'WrongPass1!' }).expect(401);
  assert.equal(bad.body.code, 'INVALID_CREDENTIALS');

  await request(app).post('/api/v1/user/login').send({ password: 'x' }).expect(400);
});

test('malformed JSON returns 400', async () => {
  const res = await request(app).post('/api/v1/user/login')
    .set('Content-Type', 'application/json').send('{"username": ').expect(400);
  assert.equal(res.body.code, 'MALFORMED_JSON');
});

test('employee routes reject missing, invalid and expired tokens', async () => {
  await request(app).get('/api/v1/emp/employees').expect(401);
  await request(app).get('/api/v1/emp/employees').set(auth('not.a.jwt')).expect(401);
  const expired = jwt.sign({ sub: new mongoose.Types.ObjectId().toString(), username: 'x' },
    process.env.JWT_SECRET, { expiresIn: -10 });
  const res = await request(app).get('/api/v1/emp/employees').set(auth(expired)).expect(401);
  assert.equal(res.body.code, 'TOKEN_EXPIRED');
});

test('create employee (JSON) 201 and validation 400', async () => {
  const res = await request(app).post('/api/v1/emp/employees').set(auth(ctx.tokenA)).send(employee()).expect(201);
  ctx.empA1 = res.body.employee_id;
  assert.equal(res.body.employee.profile_picture, null);
  assert.equal(res.body.employee.user, undefined);

  const invalid = await request(app).post('/api/v1/emp/employees').set(auth(ctx.tokenA))
    .send(employee({ salary: -5, email: 'nope', date_of_joining: '31-12-2020' })).expect(400);
  const fields = invalid.body.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['date_of_joining', 'email', 'salary']);

  // Duplicate email for the same owner -> 409
  await request(app).post('/api/v1/emp/employees').set(auth(ctx.tokenA)).send(employee()).expect(409);
});

test('create employee with profile picture (multipart) and serve it cross-origin', async () => {
  const res = await request(app).post('/api/v1/emp/employees').set(auth(ctx.tokenA))
    .field('first_name', 'Arjun').field('last_name', 'Patel').field('email', 'arjun@example.com')
    .field('position', 'QA Analyst').field('salary', '68000').field('date_of_joining', '2024-02-15')
    .field('department', 'Quality Assurance')
    .attach('profile_picture', PNG, { filename: '../../evil name.png', contentType: 'image/png' })
    .expect(201);
  const pic = res.body.employee.profile_picture;
  assert.match(pic, /^\/uploads\/[a-f0-9-]{36}\.png$/, 'random safe file name, original ignored');
  ctx.empA2 = res.body.employee_id;
  ctx.picA2 = pic;

  const img = await request(app).get(pic).expect(200);
  assert.equal(img.headers['cross-origin-resource-policy'], 'cross-origin');
  assert.equal(img.headers['content-type'], 'image/png');
});

test('upload rejects wrong type, spoofed content and files over 2 MB', async () => {
  const wrongType = await request(app).post('/api/v1/emp/employees').set(auth(ctx.tokenA))
    .field('first_name', 'Bad').field('last_name', 'File').field('email', 'bad@example.com')
    .field('position', 'Tester').field('salary', '1000').field('date_of_joining', '2024-01-01')
    .field('department', 'QA')
    .attach('profile_picture', Buffer.from('%PDF-1.4 fake'), { filename: 'cv.pdf', contentType: 'application/pdf' })
    .expect(400);
  assert.equal(wrongType.body.code, 'INVALID_FILE_TYPE');

  const spoofed = await request(app).put(`/api/v1/emp/employees/${ctx.empA1}`).set(auth(ctx.tokenA))
    .attach('profile_picture', Buffer.from('#!/bin/sh\necho hacked'), { filename: 'x.png', contentType: 'image/png' })
    .expect(400);
  assert.equal(spoofed.body.code, 'INVALID_FILE_TYPE');

  const big = await request(app).put(`/api/v1/emp/employees/${ctx.empA1}`).set(auth(ctx.tokenA))
    .attach('profile_picture', BIG_PNG, { filename: 'big.png', contentType: 'image/png' })
    .expect(400);
  assert.equal(big.body.code, 'FILE_TOO_LARGE');

  const files = fs.readdirSync(TMP_UPLOADS);
  assert.equal(files.length, 1, 'rejected uploads are never written to disk');
});

test('list, get one, update (with picture replace) for the owner', async () => {
  const list = await request(app).get('/api/v1/emp/employees').set(auth(ctx.tokenA)).expect(200);
  assert.equal(list.body.length, 2);
  assert.ok(list.body.every((e) => 'profile_picture' in e));

  const one = await request(app).get(`/api/v1/emp/employees/${ctx.empA2}`).set(auth(ctx.tokenA)).expect(200);
  assert.equal(one.body.first_name, 'Arjun');

  const upd = await request(app).put(`/api/v1/emp/employees/${ctx.empA2}`).set(auth(ctx.tokenA))
    .field('position', 'QA Lead').field('salary', '72000')
    .attach('profile_picture', PNG, { filename: 'new.png', contentType: 'image/png' })
    .expect(200);
  assert.equal(upd.body.employee.position, 'QA Lead');
  assert.equal(upd.body.employee.salary, 72000);
  assert.notEqual(upd.body.employee.profile_picture, ctx.picA2);
  assert.ok(!fs.existsSync(path.join(TMP_UPLOADS, path.basename(ctx.picA2))), 'old picture removed');
  ctx.picA2 = upd.body.employee.profile_picture;

  await request(app).get('/api/v1/emp/employees/not-an-id').set(auth(ctx.tokenA)).expect(400);
  await request(app).get(`/api/v1/emp/employees/${new mongoose.Types.ObjectId()}`).set(auth(ctx.tokenA)).expect(404);
});

test('search: owner-scoped, case-insensitive, partial, regex-safe, validated', async () => {
  await request(app).post('/api/v1/emp/employees').set(auth(ctx.tokenB))
    .send(employee({ first_name: 'Bob', email: 'bob@example.com', department: 'Engineering', position: 'Developer' }))
    .expect(201)
    .then((r) => { ctx.empB1 = r.body.employee_id; });

  const dep = await request(app).get('/api/v1/emp/employees/search?department=engin').set(auth(ctx.tokenA)).expect(200);
  assert.equal(dep.body.length, 1);
  assert.equal(dep.body[0].first_name, 'Jane', 'User B employee not leaked into User A search');

  const both = await request(app).get('/api/v1/emp/employees/search')
    .query({ department: 'QUALITY', position: 'lead' }).set(auth(ctx.tokenA)).expect(200);
  assert.equal(both.body.length, 1);

  const none = await request(app).get('/api/v1/emp/employees/search?position=astronaut').set(auth(ctx.tokenA)).expect(200);
  assert.deepEqual(none.body, []);

  const regex = await request(app).get('/api/v1/emp/employees/search').query({ department: '.*' })
    .set(auth(ctx.tokenA)).expect(200);
  assert.deepEqual(regex.body, [], '".*" is matched literally, not as a regex');

  await request(app).get('/api/v1/emp/employees/search').set(auth(ctx.tokenA)).expect(400);
  await request(app).get('/api/v1/emp/employees/search?department=a&department=b').set(auth(ctx.tokenA)).expect(400);
  await request(app).get('/api/v1/emp/employees/search?foo=bar').set(auth(ctx.tokenA)).expect(400);

  const bSearch = await request(app).get('/api/v1/emp/employees/search?department=engineering').set(auth(ctx.tokenB)).expect(200);
  assert.deepEqual(bSearch.body.map((e) => e.first_name), ['Bob']);
});

test('two-user security: B cannot read, update, replace picture of, or delete A\'s employee', async () => {
  await request(app).get(`/api/v1/emp/employees/${ctx.empA2}`).set(auth(ctx.tokenB)).expect(403);
  await request(app).put(`/api/v1/emp/employees/${ctx.empA2}`).set(auth(ctx.tokenB))
    .send({ position: 'Hacked' }).expect(403);
  const before = fs.readdirSync(TMP_UPLOADS).length;
  await request(app).put(`/api/v1/emp/employees/${ctx.empA2}`).set(auth(ctx.tokenB))
    .attach('profile_picture', PNG, { filename: 'p.png', contentType: 'image/png' }).expect(403);
  assert.equal(fs.readdirSync(TMP_UPLOADS).length, before, 'no file written for unauthorized upload');
  await request(app).delete('/api/v1/emp/employees').query({ eid: ctx.empA2 }).set(auth(ctx.tokenB)).expect(403);

  const listB = await request(app).get('/api/v1/emp/employees').set(auth(ctx.tokenB)).expect(200);
  assert.deepEqual(listB.body.map((e) => e.employee_id), [ctx.empB1]);

  // A also cannot touch B's employee
  await request(app).get(`/api/v1/emp/employees/${ctx.empB1}`).set(auth(ctx.tokenA)).expect(403);

  // Client-supplied "user" field is ignored
  const sneaky = await request(app).post('/api/v1/emp/employees').set(auth(ctx.tokenB))
    .send(employee({ email: 'sneaky@example.com', user: new mongoose.Types.ObjectId().toString() })).expect(201);
  const doc = await mongoose.connection.collection('employees').findOne({ _id: new mongoose.Types.ObjectId(sneaky.body.employee_id) });
  const bUser = await mongoose.connection.collection('users').findOne({ username: 'user_b' });
  assert.equal(doc.user.toString(), bUser._id.toString());
});

test('delete: 204, removes picture file, then 404', async () => {
  await request(app).delete('/api/v1/emp/employees').set(auth(ctx.tokenA)).expect(400);
  await request(app).delete('/api/v1/emp/employees').query({ eid: ctx.empA2 }).set(auth(ctx.tokenA)).expect(204);
  assert.ok(!fs.existsSync(path.join(TMP_UPLOADS, path.basename(ctx.picA2))), 'picture file deleted');
  await request(app).get(`/api/v1/emp/employees/${ctx.empA2}`).set(auth(ctx.tokenA)).expect(404);
});

test('CORS allows only the configured origin', async () => {
  const ok = await request(app).options('/api/v1/emp/employees')
    .set('Origin', 'http://localhost:3000')
    .set('Access-Control-Request-Method', 'GET')
    .set('Access-Control-Request-Headers', 'authorization').expect(204);
  assert.equal(ok.headers['access-control-allow-origin'], 'http://localhost:3000');
  assert.match(ok.headers['access-control-allow-headers'], /Authorization/);

  const blocked = await request(app).get('/health').set('Origin', 'http://evil.example');
  assert.equal(blocked.headers['access-control-allow-origin'], undefined);
});

test('auth rate limit returns 429 with JSON body', async () => {
  let last;
  for (let i = 0; i < 20; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    last = await request(app).post('/api/v1/user/login').send({ username: 'nobody', password: 'Wrong1!x' });
    if (last.status === 429) break;
  }
  assert.equal(last.status, 429);
  assert.equal(last.body.code, 'RATE_LIMITED');
  assert.ok(last.body.retry_after_seconds > 0);
});

test('unknown route returns JSON 404', async () => {
  const res = await request(app).get('/api/v1/nope').expect(404);
  assert.equal(res.body.status, false);
});
