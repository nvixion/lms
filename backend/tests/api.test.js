const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
require('dotenv').config();
process.env.JWT_EXPIRES_IN = '2h';

const app = require('../src/app');
const { connectDB, prisma } = require('../src/config/db');
const { seedTracks } = require('../src/controllers/track.controller');
const { seedLearningPaths } = require('../src/controllers/learningPath.controller');
const { seedAssessmentsIfNone } = require('../src/controllers/assessment.controller');

let server;
let baseUrl;

// Shared test state
const testId = Date.now();
const adminEmail = `admin_test_${testId}@nvixion.com`;
const internEmail = `intern_test_${testId}@nvixion.com`;
const otherInternEmail = `other_intern_${testId}@nvixion.com`;
const reviewerEmail = `reviewer_test_${testId}@nvixion.com`;
const mentorEmail = `mentor_test_${testId}@nvixion.com`;

let adminToken;
let internToken;
let reviewerToken;
let mentorToken;
let mentorUserId;
let internUserId;
let otherInternToken;
let otherInternId;
let sampleCohortId;
let backendTrackId;
let testLearningPathId;
let testModuleId;
let testLessonId;
let testMilestoneId;
let testSubmissionId;
let testCapstoneId;
let testNotificationId;

const request = async (endpoint, options = {}, retries = 2) => {
  const url = `${baseUrl}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  let res;
  try {
    res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (err) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 1000));
      return request(endpoint, options, retries - 1);
    }
    throw err;
  }

  if (res.status === 503 && retries > 0) {
    await new Promise((r) => setTimeout(r, 1000));
    return request(endpoint, options, retries - 1);
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch (err) {
      // Non-JSON response
    }
  } else {
    data = await res.text();
  }

  const responseHeaders = {};
  res.headers.forEach((val, key) => {
    responseHeaders[key.toLowerCase()] = val;
  });

  return { status: res.status, data, headers: responseHeaders };
};

before(async () => {
  await connectDB();
  await seedTracks();
  await seedLearningPaths();
  await seedAssessmentsIfNone();

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await prisma.$disconnect();
});

// 1. Health Check
describe('1. Health Check API', () => {
  it('GET /api/health - should return status 200 with database: connected', async () => {
    const res = await request('/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.status, 'ok');
    assert.strictEqual(res.data.database, 'connected');
    assert.ok(typeof res.data.uptime === 'number');
  });
});

// 2. Authentication & Token Lifecycle
describe('2. Authentication & Token Lifecycle', () => {
  let internRefreshToken;
  let verificationToken;
  let resetToken;

  it('POST /api/auth/register - should register ADMIN user successfully', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: adminEmail,
        password: 'AdminPassword123!',
        fullName: 'Admin Test User',
        role: 'ADMIN',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.user.role, 'ADMIN');
    assert.ok(res.data.data.accessToken);
    assert.ok(res.data.data.refreshToken);
    adminToken = res.data.data.accessToken;
  });

  it('POST /api/auth/register - should register MENTOR user successfully', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: mentorEmail,
        password: 'MentorPassword123!',
        fullName: 'Mentor Test User',
        role: 'MENTOR',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.user.role, 'MENTOR');
    mentorToken = res.data.data.accessToken;
    mentorUserId = res.data.data.user.id;
  });

  it('POST /api/auth/register - should register INTERN user successfully', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: internEmail,
        password: 'InternPassword123!',
        fullName: 'Intern Test User',
        role: 'INTERN',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.user.role, 'INTERN');
    assert.ok(res.data.data.accessToken);
    assert.ok(res.data.data.refreshToken);
    internToken = res.data.data.accessToken;
    internUserId = res.data.data.user.id;
    verificationToken = res.data.data.verificationToken;
  });

  it('POST /api/auth/register - should register OTHER_INTERN user successfully', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: otherInternEmail,
        password: 'OtherPassword123!',
        fullName: 'Other Intern User',
        role: 'INTERN',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    otherInternToken = res.data.data.accessToken;
    otherInternId = res.data.data.user.id;
  });

  it('POST /api/auth/register - should register REVIEWER user successfully', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: reviewerEmail,
        password: 'ReviewerPassword123!',
        fullName: 'Reviewer Test User',
        role: 'REVIEWER',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.user.role, 'REVIEWER');
    reviewerToken = res.data.data.accessToken;
  });

  it('POST /api/auth/login - should authenticate user and issue tokens', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: {
        email: internEmail,
        password: 'InternPassword123!',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.user.email, internEmail);
    assert.ok(res.data.data.accessToken);
    assert.ok(res.data.data.refreshToken);
    internToken = res.data.data.accessToken;
    internRefreshToken = res.data.data.refreshToken;
  });

  it('POST /api/auth/verify-email - should verify user email address', async () => {
    const res = await request('/auth/verify-email', {
      method: 'POST',
      body: {
        token: verificationToken,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.match(res.data.message, /verified successfully/i);
  });

  it('POST /api/auth/forgot-password - should generate reset token in development mode', async () => {
    const res = await request('/auth/forgot-password', {
      method: 'POST',
      body: {
        email: internEmail,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.resetToken);
    resetToken = res.data.resetToken;
  });

  it('POST /api/auth/reset-password - should reset password using token', async () => {
    const res = await request('/auth/reset-password', {
      method: 'POST',
      body: {
        token: resetToken,
        newPassword: 'UpdatedInternPassword123!',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
  });

  it('POST /api/auth/login - should login with updated password', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: {
        email: internEmail,
        password: 'UpdatedInternPassword123!',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    internToken = res.data.data.accessToken;
    internRefreshToken = res.data.data.refreshToken;
  });

  it('POST /api/auth/change-password - should reject if current password is wrong', async () => {
    const res = await request('/auth/change-password', {
      method: 'POST',
      token: internToken,
      body: {
        currentPassword: 'WrongPassword!',
        newPassword: 'BrandNewPassword123!',
      },
    });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Current password does not match/i);
  });

  it('POST /api/auth/change-password - should successfully change password and rotate tokens', async () => {
    const res = await request('/auth/change-password', {
      method: 'POST',
      token: internToken,
      body: {
        currentPassword: 'UpdatedInternPassword123!',
        newPassword: 'BrandNewPassword123!',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.accessToken);
    assert.ok(res.data.data.refreshToken);
    internToken = res.data.data.accessToken;
    internRefreshToken = res.data.data.refreshToken;
  });

  it('POST /api/auth/refresh - should rotate access and refresh tokens', async () => {
    const res = await request('/auth/refresh', {
      method: 'POST',
      body: {
        refreshToken: internRefreshToken,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.accessToken);
    assert.ok(res.data.data.refreshToken);
    internToken = res.data.data.accessToken;
    internRefreshToken = res.data.data.refreshToken;
  });

  it('POST /api/auth/logout - should revoke active session', async () => {
    const res = await request('/auth/logout', {
      method: 'POST',
      token: internToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
  });

  it('POST /api/auth/refresh - should reject revoked refresh token with 401', async () => {
    const res = await request('/auth/refresh', {
      method: 'POST',
      body: {
        refreshToken: internRefreshToken,
      },
    });

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.data.success, false);

    // Re-login intern with the brand new password to obtain valid token
    const reLogin = await request('/auth/login', {
      method: 'POST',
      body: {
        email: internEmail,
        password: 'BrandNewPassword123!',
      },
    });
    internToken = reLogin.data.data.accessToken;
  });
});

// 3. Request Validation & Error Handling
describe('3. Request Validation & Global Error Handling', () => {
  it('POST /api/auth/register - should return 400 Bad Request with field-level Zod errors', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: 'invalid-email-address',
        password: '123',
      },
    });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.data.success, false);
    assert.strictEqual(res.data.message, 'Validation failed');
    assert.ok(Array.isArray(res.data.errors));
    assert.ok(res.data.errors.some((e) => e.field === 'email'));
    assert.ok(res.data.errors.some((e) => e.field === 'password'));
    assert.ok(res.data.errors.some((e) => e.field === 'fullName'));
  });

  it('POST /api/auth/register - should return 409 Conflict when registering duplicate email', async () => {
    const dupEmail = `dup_${Date.now()}@nvixion.com`;
    await request('/auth/register', {
      method: 'POST',
      body: {
        email: dupEmail,
        password: 'ValidPassword123!',
        fullName: 'First Register',
      },
    });

    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: dupEmail,
        password: 'ValidPassword123!',
        fullName: 'Duplicate Register',
      },
    });

    assert.strictEqual(res.status, 409);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /already exists/i);
  });

  it('GET /api/users/me - should return 401 Unauthorized when token is missing', async () => {
    const res = await request('/users/me');
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.data.success, false);
  });

  it('POST /api/cohorts - should return 403 Forbidden when Intern accesses Admin endpoint', async () => {
    const res = await request('/cohorts', {
      method: 'POST',
      token: internToken,
      body: {
        name: 'Unauthorized Cohort',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000).toISOString(),
      },
    });

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Forbidden/i);
  });

  it('GET /api/non-existent-route - should return 404 Not Found in consistent JSON envelope', async () => {
    const res = await request('/non-existent-route');
    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /not found/i);
  });
});

// 4. Users, Cohorts & Tracks
describe('4. Users, Cohorts & Tracks APIs', () => {
  it('GET /api/tracks - should return all 3 tracks', async () => {
    const res = await request('/tracks', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.length >= 3);

    const backendTrack = res.data.data.find((t) => t.name === 'BACKEND');
    assert.ok(backendTrack);
    backendTrackId = backendTrack.id;
  });

  it('GET /api/tracks/:id - should fetch track by track code (BACKEND)', async () => {
    const res = await request('/tracks/BACKEND', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.name, 'BACKEND');
    assert.ok(Array.isArray(res.data.data.learningPaths));
    assert.ok(res.data.data.stats);
    assert.ok(typeof res.data.data.averageTrackCompletionPercentage === 'number');
  });

  it('GET /api/tracks/:id - should fetch track by track UUID', async () => {
    const res = await request(`/tracks/${backendTrackId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, backendTrackId);
    assert.strictEqual(res.data.data.name, 'BACKEND');
    assert.ok(Array.isArray(res.data.data.learningPaths));
  });

  it('POST /api/tracks/seed - should idempotently seed the 3 core tracks', async () => {
    const res = await request('/tracks/seed', {
      method: 'POST',
      token: adminToken,
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.length, 3);
  });

  it('PATCH /api/tracks/:id - should allow Admin to update track description', async () => {
    const res = await request(`/tracks/${backendTrackId}`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        description: 'Updated comprehensive backend engineering track description.',
      },
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.description, 'Updated comprehensive backend engineering track description.');
  });

  it('POST /api/cohorts - should allow Admin to create a new cohort', async () => {
    const cohortName = `Cohort Winter ${Date.now()}`;
    const res = await request('/cohorts', {
      method: 'POST',
      token: adminToken,
      body: {
        name: cohortName,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.name, cohortName);
    sampleCohortId = res.data.data.id;
  });

  it('GET /api/cohorts - should list all cohorts', async () => {
    const res = await request('/cohorts', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.length >= 1);
  });

  it('GET /api/cohorts - should list all cohorts with pagination and search', async () => {
    const res = await request('/cohorts?page=1&limit=5', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.pagination);
    assert.strictEqual(res.data.pagination.page, 1);
    assert.strictEqual(res.data.pagination.limit, 5);
  });

  it('PATCH /api/users/:id/assign - should allow Admin to assign track, cohort, and mentor to user', async () => {
    const res = await request(`/users/${internUserId}/assign`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        trackId: backendTrackId,
        cohortId: sampleCohortId,
        primaryMentorId: mentorUserId,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.trackId, backendTrackId);
    assert.strictEqual(res.data.data.cohortId, sampleCohortId);
    assert.strictEqual(res.data.data.primaryMentorId, mentorUserId);
  });

  it('GET /api/users/me - should return authenticated intern profile with track, cohort, and mentor', async () => {
    const res = await request('/users/me', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, internUserId);
    assert.strictEqual(res.data.data.track.id, backendTrackId);
    assert.strictEqual(res.data.data.cohort.id, sampleCohortId);
    assert.strictEqual(res.data.data.primaryMentor.id, mentorUserId);
  });

  it('GET /api/cohorts/:id - should fetch single cohort details with enrolled users, tracks, and average progress', async () => {
    const res = await request(`/cohorts/${sampleCohortId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, sampleCohortId);
    assert.ok(Array.isArray(res.data.data.users));
    assert.ok(Array.isArray(res.data.data.interns));
    assert.ok(Array.isArray(res.data.data.mentors));
    assert.ok(Array.isArray(res.data.data.assignedTracks));
    assert.ok(typeof res.data.data.averageProgressPercentage === 'number');
    assert.ok(res.data.data.stats);
    assert.ok(res.data.data.stats.totalMembers >= 1);
  });

  it('PATCH /api/cohorts/:id - should allow Admin to update cohort details and active status', async () => {
    const res = await request(`/cohorts/${sampleCohortId}`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        description: 'Updated comprehensive training cohort description',
        isActive: true,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.description, 'Updated comprehensive training cohort description');
    assert.strictEqual(res.data.data.isActive, true);
  });

  it('POST /api/cohorts/:id/members - should allow Admin to enroll member into cohort', async () => {
    const res = await request(`/cohorts/${sampleCohortId}/members`, {
      method: 'POST',
      token: adminToken,
      body: {
        userIds: [otherInternId],
        trackId: backendTrackId,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.enrolledCount, 1);
  });

  it('DELETE /api/cohorts/:id/members/:userId - should allow Admin to remove member from cohort', async () => {
    const res = await request(`/cohorts/${sampleCohortId}/members/${otherInternId}`, {
      method: 'DELETE',
      token: adminToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.userId, otherInternId);
  });

  it('Cohort Lifecycle - should create and safely remove temporary cohort (DELETE /api/cohorts/:id)', async () => {
    const createRes = await request('/cohorts', {
      method: 'POST',
      token: adminToken,
      body: {
        name: `Temp Cohort To Delete ${Date.now()}`,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
    });
    assert.strictEqual(createRes.status, 201);
    const tempId = createRes.data.data.id;

    const delRes = await request(`/cohorts/${tempId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.strictEqual(delRes.status, 200);
    assert.strictEqual(delRes.data.success, true);

    const checkRes = await request(`/cohorts/${tempId}`, { token: adminToken });
    assert.strictEqual(checkRes.status, 404);
  });

  it('RBAC Audit - should return 403 when REVIEWER attempts to create cohort (POST /api/cohorts)', async () => {
    const res = await request('/cohorts', {
      method: 'POST',
      token: reviewerToken,
      body: {
        name: 'Reviewer Created Cohort',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000).toISOString(),
      },
    });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Forbidden/i);
  });

  it('RBAC Audit - should return 403 when MENTOR attempts to create cohort (POST /api/cohorts)', async () => {
    const res = await request('/cohorts', {
      method: 'POST',
      token: mentorToken,
      body: {
        name: 'Mentor Created Cohort',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000).toISOString(),
      },
    });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Forbidden/i);
  });

  it('RBAC Audit - should return 403 when REVIEWER attempts to update cohort (PATCH /api/cohorts/:id)', async () => {
    const res = await request(`/cohorts/${sampleCohortId}`, {
      method: 'PATCH',
      token: reviewerToken,
      body: { name: 'Unauthorized Reviewer Edit' },
    });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Forbidden/i);
  });

  it('RBAC Audit - should return 403 when REVIEWER attempts to delete user (DELETE /api/users/:id)', async () => {
    const res = await request(`/users/${otherInternId}`, {
      method: 'DELETE',
      token: reviewerToken,
    });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Forbidden/i);
  });

  it('RBAC Audit - should return 403 when INTERN attempts to enroll cohort members', async () => {
    const res = await request(`/cohorts/${sampleCohortId}/members`, {
      method: 'POST',
      token: internToken,
      body: { userIds: [otherInternId] },
    });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
  });

  it('PATCH /api/users/me - should update profile bio, skills, and portfolioLinks', async () => {
    const res = await request('/users/me', {
      method: 'PATCH',
      token: internToken,
      body: {
        bio: 'Senior Cloud & Backend Engineer Intern',
        skills: ['Node.js', 'PostgreSQL', 'Prisma', 'Docker'],
        portfolioLinks: ['https://github.com/intern', 'https://intern.portfolio.dev'],
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.bio, undefined); // In sanitized response it's inside res.data.data
    assert.strictEqual(res.data.data.bio, 'Senior Cloud & Backend Engineer Intern');
    assert.strictEqual(res.data.data.skills.length, 4);
    assert.strictEqual(res.data.data.portfolioLinks.length, 2);
  });

  it('GET /api/users - should allow Admin to list users with pagination', async () => {
    const res = await request('/users?role=INTERN', { token: adminToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.pagination);
  });

  it('GET /api/users/:id - should allow user to view their own profile with progressStats', async () => {
    const res = await request(`/users/${internUserId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, internUserId);
    assert.ok(res.data.data.progressStats);
  });

  it('GET /api/users/:id - should allow assigned MENTOR to view their mentee profile', async () => {
    const res = await request(`/users/${internUserId}`, { token: mentorToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, internUserId);
    assert.ok(res.data.data.progressStats);
  });

  it('GET /api/users/:id - should return 403 Forbidden when another intern views this profile', async () => {
    const res = await request(`/users/${internUserId}`, { token: otherInternToken });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Forbidden/i);
  });

  it('GET /api/users/mentors/:mentorId/mentees - should allow assigned MENTOR to list their mentees', async () => {
    const res = await request(`/users/mentors/${mentorUserId}/mentees`, { token: mentorToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.length >= 1);
    assert.ok(res.data.data.some((m) => m.id === internUserId));
    assert.ok(res.data.data[0].progressStats);
  });

  it('GET /api/users/mentors/:mentorId/mentees - should return 403 when an intern tries to access mentees list', async () => {
    const res = await request(`/users/mentors/${mentorUserId}/mentees`, { token: internToken });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Forbidden/i);
  });

  it('PATCH /api/users/:id - should allow Admin to update user details', async () => {
    const res = await request(`/users/${otherInternId}`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        fullName: 'Updated Other Intern Name',
        isVerified: true,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.fullName, 'Updated Other Intern Name');
    assert.strictEqual(res.data.data.isVerified, true);
  });

  it('PATCH /api/users/:id - should return 403 when intern attempts admin update', async () => {
    const res = await request(`/users/${otherInternId}`, {
      method: 'PATCH',
      token: internToken,
      body: {
        fullName: 'Hacked Name',
      },
    });

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
  });

  it('DELETE /api/users/:id - should return 403 when intern attempts user deletion', async () => {
    const res = await request(`/users/${otherInternId}`, {
      method: 'DELETE',
      token: internToken,
    });

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
  });

  it('DELETE /api/users/:id - should allow Admin to safely delete a user account', async () => {
    const res = await request(`/users/${otherInternId}`, {
      method: 'DELETE',
      token: adminToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.match(res.data.message, /deleted successfully/i);
  });
});

// 5. Learning Paths, Modules, Lessons & Progress APIs
describe('5. Learning Paths, Modules, Lessons & Progress APIs', () => {
  let tempLearningPathId;
  let tempModuleId;
  let tempLessonId;

  before(async () => {
    const [adminLogin, mentorLogin, internLogin] = await Promise.all([
      request('/auth/login', { method: 'POST', body: { email: adminEmail, password: 'AdminPassword123!' } }),
      request('/auth/login', { method: 'POST', body: { email: mentorEmail, password: 'MentorPassword123!' } }),
      request('/auth/login', { method: 'POST', body: { email: internEmail, password: 'NewInternPassword123!' } }),
    ]);
    if (adminLogin.data?.data?.accessToken) adminToken = adminLogin.data.data.accessToken;
    if (mentorLogin.data?.data?.accessToken) mentorToken = mentorLogin.data.data.accessToken;
    if (internLogin.data?.data?.accessToken) internToken = internLogin.data.data.accessToken;

    if (!backendTrackId) {
      const tracksRes = await request('/tracks', { token: adminToken });
      const bTrack = tracksRes.data?.data?.find((t) => t.name === 'BACKEND');
      if (bTrack) backendTrackId = bTrack.id;
    }
  });

  it('GET /api/learning-paths - should return seeded learning paths with module and lesson details, nextLesson & progress', async () => {
    const res = await request('/learning-paths', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.length >= 3);

    const lp = res.data.data.find((p) => p.trackId === backendTrackId) || res.data.data[0];
    assert.ok(lp.modules.length > 0);
    assert.ok(lp.modules[0].lessons.length > 0);
    assert.ok(typeof lp.totalModules === 'number');
    assert.ok(typeof lp.totalLessons === 'number');
    assert.ok(typeof lp.completedLessons === 'number');
    assert.ok(typeof lp.progressPercentage === 'number');
    assert.ok(typeof lp.progress.completionPercentage === 'number');

    testLearningPathId = lp.id;
    testModuleId = lp.modules[0].id;
    testLessonId = lp.modules[0].lessons[0].id;
    testMilestoneId = lp.modules[0].milestones[0]?.id;
  });

  it('GET /api/learning-paths - should support filtering by trackCode (BACKEND)', async () => {
    const res = await request('/learning-paths?trackCode=BACKEND', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.length >= 1);
    assert.ok(res.data.data.every((lp) => lp.track.name === 'BACKEND'));
  });

  it('GET /api/learning-paths/:id - should return single learning path details with progress and nextLesson', async () => {
    const res = await request(`/learning-paths/${testLearningPathId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, testLearningPathId);
    assert.ok(res.data.data.totalModules >= 1);
    assert.ok(res.data.data.totalLessons >= 1);
  });

  it('POST /api/learning-paths - should allow Admin to create a custom learning path', async () => {
    const res = await request('/learning-paths', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Advanced Cloud & DevOps Architecture',
        description: 'Terraform, Kubernetes, and Observability with Prometheus.',
        trackId: backendTrackId,
        cohortId: sampleCohortId,
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.title, 'Advanced Cloud & DevOps Architecture');
    tempLearningPathId = res.data.data.id;
  });

  it('PATCH /api/learning-paths/:id - should allow Admin to update learning path details', async () => {
    const res = await request(`/learning-paths/${tempLearningPathId}`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        title: 'Advanced Cloud, SRE & Platform Engineering',
        description: 'Updated curriculum description.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.title, 'Advanced Cloud, SRE & Platform Engineering');
  });

  it('DELETE /api/learning-paths/:id - should allow Admin to safely delete a learning path', async () => {
    const res = await request(`/learning-paths/${tempLearningPathId}`, {
      method: 'DELETE',
      token: adminToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.match(res.data.message, /deleted successfully/i);
  });

  it('GET /api/modules - should list modules filterable by learningPathId with lesson counts and user progress', async () => {
    const res = await request(`/modules?learningPathId=${testLearningPathId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.data.length > 0);
    assert.ok(typeof res.data.data[0].totalLessons === 'number');
    assert.ok(typeof res.data.data[0].progressPercentage === 'number');
  });

  it('GET /api/modules/:id - should return single module details with progress and lessons', async () => {
    const res = await request(`/modules/${testModuleId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, testModuleId);
    assert.ok(Array.isArray(res.data.data.lessons));
  });

  it('POST /api/modules - should allow Admin to create a new module', async () => {
    const res = await request('/modules', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Microservices & Message Brokers',
        description: 'Deep dive into RabbitMQ and Kafka event-driven architectures.',
        order: 9,
        durationMins: 60,
        learningPathId: testLearningPathId,
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.title, 'Microservices & Message Brokers');
    tempModuleId = res.data.data.id;
  });

  it('PATCH /api/modules/reorder - should allow Admin/Mentor to reorder module sequences', async () => {
    const res = await request('/modules/reorder', {
      method: 'PATCH',
      token: adminToken,
      body: {
        items: [
          { id: testModuleId, order: 2 },
          { id: tempModuleId, order: 1 },
        ],
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.length, 2);
  });

  it('PATCH /api/modules/:id - should allow Admin to update module details', async () => {
    const res = await request(`/modules/${tempModuleId}`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        title: 'Distributed Systems & Event Streams',
        durationMins: 75,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.title, 'Distributed Systems & Event Streams');
    assert.strictEqual(res.data.data.durationMins, 75);
  });

  it('DELETE /api/modules/:id - should allow Admin to delete a module', async () => {
    const res = await request(`/modules/${tempModuleId}`, {
      method: 'DELETE',
      token: adminToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.match(res.data.message, /deleted successfully/i);
  });

  it('GET /api/lessons - should list lessons filterable by moduleId with user completion status', async () => {
    const res = await request(`/lessons?moduleId=${testModuleId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.data.length > 0);
    assert.ok(typeof res.data.data[0].isCompleted === 'boolean');
  });

  it('GET /api/lessons/:id - should return single lesson details with module context and engagement timestamps', async () => {
    const res = await request(`/lessons/${testLessonId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, testLessonId);
    assert.ok(res.data.data.module);
    assert.ok(res.data.data.lastAccessedAt);
    assert.ok(res.data.data.startedAt);
  });

  it('POST /api/lessons - should allow Admin to create a lesson inside a module', async () => {
    const res = await request('/lessons', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Event-Driven Systems: AMQP & Kafka Topics',
        content: 'Overview of consumer groups, partitions, and message acknowledgments.',
        order: 99,
        durationMins: 25,
        type: 'READING',
        moduleId: testModuleId,
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.title, 'Event-Driven Systems: AMQP & Kafka Topics');
    tempLessonId = res.data.data.id;
  });

  it('PATCH /api/lessons/:id - should allow Admin to update lesson details', async () => {
    const res = await request(`/lessons/${tempLessonId}`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        title: 'Event-Driven Systems: Kafka Partitions & Offsets',
        type: 'VIDEO',
        durationMins: 30,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.title, 'Event-Driven Systems: Kafka Partitions & Offsets');
    assert.strictEqual(res.data.data.type, 'VIDEO');
  });

  it('DELETE /api/lessons/:id - should allow Admin to delete a lesson', async () => {
    const res = await request(`/lessons/${tempLessonId}`, {
      method: 'DELETE',
      token: adminToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.match(res.data.message, /deleted successfully/i);
  });

  it('PATCH /api/lessons/reorder - should allow Admin/Mentor to reorder lesson sequence', async () => {
    const res = await request('/lessons/reorder', {
      method: 'PATCH',
      token: adminToken,
      body: {
        items: [
          { id: testLessonId, order: 1 },
        ],
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.length, 1);
  });

  it('POST /api/lessons/:id/complete - should mark lesson as completed and update module & learning path progress with timestamps', async () => {
    const res = await request(`/lessons/${testLessonId}/complete`, {
      method: 'POST',
      token: internToken,
      body: {
        completed: true,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.isCompleted, true);
    assert.ok(res.data.data.completedAt);
    assert.ok(res.data.data.startedAt);
    assert.ok(res.data.data.lastAccessedAt);
    assert.ok(res.data.data.moduleProgress.completedLessons >= 1);
    assert.ok(res.data.data.learningPathProgress.completedLessons >= 1);
  });

  it('POST /api/lessons/:id/complete - should allow toggling completion back to incomplete with completed: false and clear completedAt', async () => {
    const res = await request(`/lessons/${testLessonId}/complete`, {
      method: 'POST',
      token: internToken,
      body: {
        completed: false,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.isCompleted, false);
    assert.strictEqual(res.data.data.completedAt, null);
    assert.ok(res.data.data.startedAt);
    assert.ok(res.data.data.lastAccessedAt);
  });

  it('POST /api/lessons/:id/complete - should re-complete lesson for progress tracking', async () => {
    const res = await request(`/lessons/${testLessonId}/complete`, {
      method: 'POST',
      token: internToken,
      body: {
        completed: true,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.isCompleted, true);
    assert.ok(res.data.data.completedAt);
  });

  it('GET /api/progress/history - should return user chronological lesson activity log with context', async () => {
    const res = await request('/progress/history?page=1&limit=10', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.data.length >= 1);
    assert.ok(res.data.pagination);
    assert.strictEqual(res.data.pagination.page, 1);
    assert.ok(res.data.data[0].lesson);
    assert.ok(res.data.data[0].lesson.module);
    assert.ok(res.data.data[0].lastAccessedAt);
  });

  it('GET /api/progress/me - should return comprehensive progress overview for the authenticated intern', async () => {
    const res = await request('/progress/me', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.totalLessons >= 1);
    assert.ok(res.data.data.completedLessons >= 1);
    assert.ok(typeof res.data.data.progressPercentage === 'number');
    assert.ok(Array.isArray(res.data.data.modules));
    assert.ok(res.data.data.milestonesSummary);
  });

  it('GET /api/progress/users/:userId - should allow assigned Mentor to view mentee curriculum progress', async () => {
    const res = await request(`/progress/users/${internUserId}`, { token: mentorToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.user.id, internUserId);
    assert.ok(res.data.data.totalLessons >= 1);
  });

  it('GET /api/progress/users/:userId - should allow Admin to view any user curriculum progress', async () => {
    const res = await request(`/progress/users/${internUserId}`, { token: adminToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.user.id, internUserId);
  });

  it('GET /api/progress/users/:userId - should return 403 when intern attempts to view mentor progress', async () => {
    const res = await request(`/progress/users/${mentorUserId}`, { token: internToken });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
    assert.match(res.data.message, /Forbidden/i);
  });

  describe('Prerequisite Modules & Sequential Lesson Unlocking', () => {
    let prereqModuleId;
    let targetModuleId;
    let prereqLessonId;
    let targetLesson1Id;
    let targetLesson2Id;

    before(async () => {
      // 1. Create Prerequisite Module A
      const modARes = await request('/modules', {
        method: 'POST',
        token: adminToken,
        body: {
          title: 'Prerequisite Module A',
          description: 'Foundation module that must be completed first.',
          order: 80,
          durationMins: 45,
          learningPathId: testLearningPathId,
        },
      });
      prereqModuleId = modARes.data.data.id;

      // Create Lesson in Module A
      const lessonARes = await request('/lessons', {
        method: 'POST',
        token: adminToken,
        body: {
          title: 'Foundation Lesson A1',
          content: 'Foundational concepts.',
          order: 1,
          durationMins: 20,
          type: 'READING',
          moduleId: prereqModuleId,
        },
      });
      prereqLessonId = lessonARes.data.data.id;

      // 2. Create Target Module B with prerequisiteModuleId pointing to Module A
      const modBRes = await request('/modules', {
        method: 'POST',
        token: adminToken,
        body: {
          title: 'Target Module B (Locked)',
          description: 'Advanced module requiring Module A.',
          order: 81,
          durationMins: 60,
          learningPathId: testLearningPathId,
          prerequisiteModuleId: prereqModuleId,
        },
      });
      targetModuleId = modBRes.data.data.id;

      // Create two sequential lessons in Module B: Lesson B1 (order: 1) and Lesson B2 (order: 2)
      const lessonB1Res = await request('/lessons', {
        method: 'POST',
        token: adminToken,
        body: {
          title: 'Advanced Lesson B1 (Sequential 1)',
          content: 'Advanced lesson 1.',
          order: 1,
          durationMins: 30,
          type: 'READING',
          moduleId: targetModuleId,
        },
      });
      targetLesson1Id = lessonB1Res.data.data.id;

      const lessonB2Res = await request('/lessons', {
        method: 'POST',
        token: adminToken,
        body: {
          title: 'Advanced Lesson B2 (Sequential 2)',
          content: 'Advanced lesson 2.',
          order: 2,
          durationMins: 30,
          type: 'READING',
          moduleId: targetModuleId,
        },
      });
      targetLesson2Id = lessonB2Res.data.data.id;
    });

    after(async () => {
      // Clean up test lessons and modules safely
      if (targetLesson2Id) await request(`/lessons/${targetLesson2Id}`, { method: 'DELETE', token: adminToken });
      if (targetLesson1Id) await request(`/lessons/${targetLesson1Id}`, { method: 'DELETE', token: adminToken });
      if (targetModuleId) await request(`/modules/${targetModuleId}`, { method: 'DELETE', token: adminToken });
      if (prereqLessonId) await request(`/lessons/${prereqLessonId}`, { method: 'DELETE', token: adminToken });
      if (prereqModuleId) await request(`/modules/${prereqModuleId}`, { method: 'DELETE', token: adminToken });
    });

    it('GET /api/modules/:id - should report isUnlocked: false for an intern when prerequisite module is incomplete', async () => {
      const res = await request(`/modules/${targetModuleId}`, { token: internToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.data.isUnlocked, false);
      assert.strictEqual(res.data.data.prerequisiteModuleId, prereqModuleId);
      // All lessons in locked module should also be isUnlocked: false
      assert.ok(res.data.data.lessons.every((l) => l.isUnlocked === false));
    });

    it('GET /api/lessons/:id - should return 403 Forbidden when intern attempts to access a lesson in a locked module', async () => {
      const res = await request(`/lessons/${targetLesson1Id}`, { token: internToken });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /Prerequisite module must be 100% completed/i);
    });

    it('POST /api/lessons/:id/complete - should return 403 Forbidden when intern attempts to complete a lesson in a locked module', async () => {
      const res = await request(`/lessons/${targetLesson1Id}/complete`, {
        method: 'POST',
        token: internToken,
        body: { completed: true },
      });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /Prerequisite module must be 100% completed/i);
    });

    it('POST /api/lessons/:id/complete - should unlock target module when intern 100% completes prerequisite module', async () => {
      // Complete prerequisite module's only lesson
      const compRes = await request(`/lessons/${prereqLessonId}/complete`, {
        method: 'POST',
        token: internToken,
        body: { completed: true },
      });
      assert.strictEqual(compRes.status, 200);
      assert.strictEqual(compRes.data.success, true);

      // Now target module should be isUnlocked: true
      const modRes = await request(`/modules/${targetModuleId}`, { token: internToken });
      assert.strictEqual(modRes.status, 200);
      assert.strictEqual(modRes.data.data.isUnlocked, true);

      // First lesson in module should now be unlocked, second lesson should still be locked
      const l1 = modRes.data.data.lessons.find((l) => l.id === targetLesson1Id);
      const l2 = modRes.data.data.lessons.find((l) => l.id === targetLesson2Id);
      assert.strictEqual(l1.isUnlocked, true);
      assert.strictEqual(l2.isUnlocked, false);
    });

    it('GET /api/lessons/:id - should allow intern to access unlocked Lesson 1, but return 403 for locked Lesson 2', async () => {
      // Lesson 1 is unlocked
      const res1 = await request(`/lessons/${targetLesson1Id}`, { token: internToken });
      assert.strictEqual(res1.status, 200);
      assert.strictEqual(res1.data.success, true);
      assert.strictEqual(res1.data.data.isUnlocked, true);

      // Lesson 2 is still locked sequentially
      const res2 = await request(`/lessons/${targetLesson2Id}`, { token: internToken });
      assert.strictEqual(res2.status, 403);
      assert.strictEqual(res2.data.success, false);
      assert.match(res2.data.message, /complete previous lessons in this module/i);
    });

    it('POST /api/lessons/:id/complete - should return 403 when attempting to complete Lesson 2 before Lesson 1', async () => {
      const res = await request(`/lessons/${targetLesson2Id}/complete`, {
        method: 'POST',
        token: internToken,
        body: { completed: true },
      });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /complete previous lessons in this module/i);
    });

    it('POST /api/lessons/:id/complete - should sequentially unlock Lesson 2 after Lesson 1 is completed', async () => {
      // Complete Lesson 1
      const comp1Res = await request(`/lessons/${targetLesson1Id}/complete`, {
        method: 'POST',
        token: internToken,
        body: { completed: true },
      });
      assert.strictEqual(comp1Res.status, 200);
      assert.strictEqual(comp1Res.data.success, true);

      // Now Lesson 2 should be accessible and completeable
      const res2 = await request(`/lessons/${targetLesson2Id}`, { token: internToken });
      assert.strictEqual(res2.status, 200);
      assert.strictEqual(res2.data.success, true);

      const comp2Res = await request(`/lessons/${targetLesson2Id}/complete`, {
        method: 'POST',
        token: internToken,
        body: { completed: true },
      });
      assert.strictEqual(comp2Res.status, 200);
      assert.strictEqual(comp2Res.data.success, true);
      assert.strictEqual(comp2Res.data.data.isCompleted, true);
    });

    it('GET /api/learning-paths/:id - should compute isUnlocked accurately on both modules and lessons for intern', async () => {
      const res = await request(`/learning-paths/${testLearningPathId}`, { token: internToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);

      const targetMod = res.data.data.modules.find((m) => m.id === targetModuleId);
      assert.ok(targetMod);
      assert.strictEqual(targetMod.isUnlocked, true);
      assert.strictEqual(targetMod.lessons.length, 2);
      assert.ok(targetMod.lessons.every((l) => l.isUnlocked === true));
    });
  });
});

// 6. Milestones & Submissions
describe('6. Milestones & Submissions APIs', () => {
  before(async () => {
    const [adminLogin, reviewerLogin, internLogin] = await Promise.all([
      request('/auth/login', { method: 'POST', body: { email: adminEmail, password: 'AdminPassword123!' } }),
      request('/auth/login', { method: 'POST', body: { email: reviewerEmail, password: 'ReviewerPassword123!' } }),
      request('/auth/login', { method: 'POST', body: { email: internEmail, password: 'NewInternPassword123!' } }),
    ]);
    if (adminLogin.data?.data?.accessToken) adminToken = adminLogin.data.data.accessToken;
    if (reviewerLogin.data?.data?.accessToken) reviewerToken = reviewerLogin.data.data.accessToken;
    if (internLogin.data?.data?.accessToken) internToken = internLogin.data.data.accessToken;
  });
  it('GET /api/milestones - should list milestones and include intern status', async () => {
    const res = await request('/milestones', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.length > 0);

    const milestone = res.data.data.find((m) => m.id === testMilestoneId) || res.data.data[0];
    testMilestoneId = milestone.id;
    assert.ok(['NOT_STARTED', 'SUBMITTED', 'ACHIEVED', 'REVISION_REQUIRED', 'UNDER_REVIEW'].includes(milestone.status));
  });

  it('POST /api/milestones - should allow Admin to create a new milestone', async () => {
    const res = await request('/milestones', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Distributed Transaction Saga Implementation',
        description: 'Implement choreography saga with outbox pattern.',
        order: 5,
        rubricCriteria: ['Outbox pattern idempotency', 'Compensating transactions', 'Dead-letter queue retry'],
        moduleId: testModuleId,
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.title, 'Distributed Transaction Saga Implementation');
  });

  it('POST /api/milestones/:id/submit - should allow Intern to submit milestone deliverable', async () => {
    const res = await request(`/milestones/${testMilestoneId}/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        artifactUrl: 'https://github.com/nvixion/milestone-submission-v1',
        notes: 'Implemented comprehensive test suite with 100% coverage.',
        version: 'v1.0',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.status, 'SUBMITTED');
    assert.strictEqual(res.data.data.version, 'v1.0');
    testSubmissionId = res.data.data.id;
  });

  it('GET /api/milestones/submissions/queue - should allow Reviewer/Admin to retrieve pending submissions', async () => {
    const res = await request('/milestones/submissions/queue', { token: reviewerToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));

    const targetSub = res.data.data.find((s) => s.id === testSubmissionId);
    assert.ok(targetSub);
    assert.strictEqual(targetSub.status, 'SUBMITTED');
  });

  it('PATCH /api/milestones/submissions/:submissionId/review - should allow Reviewer to grade submission', async () => {
    const res = await request(`/milestones/submissions/${testSubmissionId}/review`, {
      method: 'PATCH',
      token: reviewerToken,
      body: {
        status: 'ACHIEVED',
        score: 98.5,
        feedback: 'Exceptional submission with flawless architecture and test coverage!',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.status, 'ACHIEVED');
    assert.strictEqual(res.data.data.score, 98.5);
    assert.strictEqual(res.data.data.reviewer.role, 'REVIEWER');
  });

  it('GET /api/milestones/:id - should reflect graded status and score to Intern', async () => {
    const res = await request(`/milestones/${testMilestoneId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.submissions.length > 0);

    const submission = res.data.data.submissions.find((s) => s.id === testSubmissionId);
    assert.ok(submission);
    assert.strictEqual(submission.status, 'ACHIEVED');
    assert.strictEqual(submission.score, 98.5);
    assert.ok(submission.reviewer);
  });
});

// 7. Bulk CSV Intern Enrollment & User Assignments
describe('7. Bulk CSV Intern Enrollment & Mentor Assignment APIs', () => {
  const bulkCsvInternEmail = `csv_intern_${testId}@nvixion.com`;
  let bulkEnrolledUserId;

  it('POST /api/cohorts/:id/enroll-csv - should bulk enroll interns, resolve tracks, and assign mentors', async () => {
    const res = await request(`/cohorts/${sampleCohortId}/enroll-csv`, {
      method: 'POST',
      token: adminToken,
      body: {
        rows: [
          {
            fullName: 'CSV Enrolled Intern',
            email: bulkCsvInternEmail,
            trackCode: 'BACKEND',
            mentorEmail: mentorEmail,
          },
          {
            fullName: 'Existing Test Intern',
            email: internEmail,
            trackCode: 'BACKEND',
            mentorEmail: mentorEmail,
          },
        ],
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.enrolledCount, 2);
    assert.strictEqual(res.data.data.createdUsers, 1);
    assert.strictEqual(res.data.data.updatedUsers, 1);
    assert.strictEqual(res.data.data.skippedOrErrors.length, 0);

    // Verify database assignment for newly created user
    const newUser = await prisma.user.findUnique({
      where: { email: bulkCsvInternEmail },
      include: { track: true, cohort: true, primaryMentor: true },
    });
    assert.ok(newUser);
    assert.strictEqual(newUser.cohortId, sampleCohortId);
    assert.strictEqual(newUser.trackId, backendTrackId);
    assert.strictEqual(newUser.primaryMentorId, mentorUserId);
    bulkEnrolledUserId = newUser.id;
  });

  it('POST /api/cohorts/:id/enroll-csv - should return 404 if cohort does not exist', async () => {
    const fakeCohortId = '00000000-0000-0000-0000-000000000000';
    const res = await request(`/cohorts/${fakeCohortId}/enroll-csv`, {
      method: 'POST',
      token: adminToken,
      body: {
        rows: [
          {
            fullName: 'Test User',
            email: `fake_${Date.now()}@nvixion.com`,
          },
        ],
      },
    });

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.data.success, false);
  });

  it('POST /api/cohorts/:id/enroll-csv - should return 403 for unauthorized INTERN user', async () => {
    const res = await request(`/cohorts/${sampleCohortId}/enroll-csv`, {
      method: 'POST',
      token: internToken,
      body: {
        rows: [{ fullName: 'Test', email: 'test@nvixion.com' }],
      },
    });

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
  });

  it('PATCH /api/users/:id/assign - should allow Admin to update mentor, cohort, and track assignments', async () => {
    const res = await request(`/users/${bulkEnrolledUserId}/assign`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        cohortId: sampleCohortId,
        trackId: backendTrackId,
        primaryMentorId: mentorUserId,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.primaryMentorId, mentorUserId);
    assert.strictEqual(res.data.data.cohortId, sampleCohortId);
    assert.strictEqual(res.data.data.trackId, backendTrackId);
  });
});

// 8. Notifications & Preferences APIs
describe('8. Notifications & Preferences APIs', () => {
  it('GET /api/notifications/preferences - should return default notification preferences', async () => {
    const res = await request('/notifications/preferences', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.userId, internUserId);
    assert.strictEqual(res.data.data.mentorFeedback, true);
    assert.strictEqual(res.data.data.reviewUpdates, true);
    assert.strictEqual(res.data.data.overdueMilestones, true);
    assert.strictEqual(res.data.data.upcomingDeadlines, true);
  });

  it('PATCH /api/notifications/preferences - should update user notification preferences', async () => {
    const res = await request('/notifications/preferences', {
      method: 'PATCH',
      token: internToken,
      body: {
        emailDigest: true,
        upcomingDeadlines: true,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.emailDigest, true);
  });

  it('GET /api/notifications - should list user notifications and include automated mentor feedback notification', async () => {
    const res = await request('/notifications', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data.notifications));
    assert.ok(typeof res.data.data.unreadCount === 'number');

    // Verify the mentor feedback notification generated from milestone review earlier
    const feedbackNotif = res.data.data.notifications.find((n) => n.type === 'MENTOR_FEEDBACK');
    assert.ok(feedbackNotif, 'Should have received MENTOR_FEEDBACK notification from milestone review');
    assert.strictEqual(feedbackNotif.userId, internUserId);
    assert.strictEqual(feedbackNotif.isRead, false);
    testNotificationId = feedbackNotif.id;
  });

  it('GET /api/notifications?unreadOnly=true - should filter unread notifications only', async () => {
    const res = await request('/notifications?unreadOnly=true', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.notifications.every((n) => n.isRead === false));
  });

  it('PATCH /api/notifications/:id/read - should mark a single notification as read', async () => {
    const res = await request(`/notifications/${testNotificationId}/read`, {
      method: 'PATCH',
      token: internToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, testNotificationId);
    assert.strictEqual(res.data.data.isRead, true);
  });

  it('PATCH /api/notifications/read-all - should mark all user notifications as read', async () => {
    const res = await request('/notifications/read-all', {
      method: 'PATCH',
      token: internToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(typeof res.data.data.count === 'number');

    // Confirm unread count is now 0
    const listRes = await request('/notifications?unreadOnly=true', { token: internToken });
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.data.data.unreadCount, 0);
  });
});

// 9. Capstone Workspace & 5-Stage Review Workflow APIs
describe('9. Capstone Workspace & 5-Stage Review Workflow APIs', () => {
  it('GET /api/capstones/cohort/:cohortId - should auto-seed realistic default Capstone Workspace with all 5 stages', async () => {
    const res = await request(`/capstones/cohort/${sampleCohortId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.title.includes('Capstone Project'));
    assert.strictEqual(res.data.data.cohortId, sampleCohortId);
    assert.ok(res.data.data.projectScope.length > 20);
    assert.strictEqual(res.data.data.sprintPlans.length, 5);
    assert.strictEqual(res.data.data.deliverables.length, 5);
    assert.strictEqual(res.data.data.checkpoints.length, 5);

    // Verify all 5 review stages exist
    assert.strictEqual(res.data.data.reviews.length, 5);
    const stages = res.data.data.reviews.map((r) => r.stage);
    assert.ok(stages.includes('PRD_SIGNOFF'));
    assert.ok(stages.includes('DESIGN_REVIEW'));
    assert.ok(stages.includes('MVP_DEMO'));
    assert.ok(stages.includes('MIDPOINT_REVIEW'));
    assert.ok(stages.includes('FINAL_DEMO'));
    assert.ok(res.data.data.reviews.every((r) => r.status === 'NOT_STARTED'));

    testCapstoneId = res.data.data.id;
  });

  it('GET /api/capstones - should list capstone workspaces', async () => {
    const res = await request('/capstones', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.data.some((c) => c.id === testCapstoneId));
  });

  it('GET /api/capstones/:id - should get single capstone workspace by ID', async () => {
    const res = await request(`/capstones/${testCapstoneId}`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.id, testCapstoneId);
    assert.strictEqual(res.data.data.reviews.length, 5);
  });

  it('PATCH /api/capstones/:id - should allow Admin/Mentor to update scope and repo details', async () => {
    const res = await request(`/capstones/${testCapstoneId}`, {
      method: 'PATCH',
      token: mentorToken,
      body: {
        repoUrl: 'https://github.com/nvixion/nvixion-capstone-prod',
        projectScope: 'Updated production-grade fullstack LMS platform with multi-tenant isolation.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.repoUrl, 'https://github.com/nvixion/nvixion-capstone-prod');
    assert.strictEqual(
      res.data.data.projectScope,
      'Updated production-grade fullstack LMS platform with multi-tenant isolation.'
    );
  });

  // Stage 1: PRD_SIGNOFF
  it('POST /api/capstones/:id/stages/PRD_SIGNOFF/submit - should allow Intern to submit PRD artifact', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/PRD_SIGNOFF/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        artifactUrl: 'https://docs.nvixion.io/specs/prd-v1',
        notes: 'Finalized PRD with user stories, technical architecture, and ERD diagrams.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'PRD_SIGNOFF');
    assert.strictEqual(res.data.data.status, 'SUBMITTED');
    assert.strictEqual(res.data.data.artifactUrl, 'https://docs.nvixion.io/specs/prd-v1');
  });

  it('PATCH /api/capstones/:id/stages/PRD_SIGNOFF/review - should allow Reviewer to approve PRD stage and trigger notification', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/PRD_SIGNOFF/review`, {
      method: 'PATCH',
      token: reviewerToken,
      body: {
        status: 'APPROVED',
        score: 95.0,
        feedback: 'PRD is well-structured, clear requirements and thorough technical spec.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'PRD_SIGNOFF');
    assert.strictEqual(res.data.data.status, 'APPROVED');
    assert.strictEqual(res.data.data.score, 95.0);
  });

  // Stage 2: DESIGN_REVIEW
  it('POST /api/capstones/:id/stages/DESIGN_REVIEW/submit - should allow Intern to submit Figma designs', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/DESIGN_REVIEW/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        artifactUrl: 'https://figma.com/file/nvixion-designs-v2',
        notes: 'Interactive Figma design system with tokens, responsive layouts, and dark mode.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'DESIGN_REVIEW');
    assert.strictEqual(res.data.data.status, 'SUBMITTED');
  });

  it('PATCH /api/capstones/:id/stages/DESIGN_REVIEW/review - should allow Mentor to request changes on DESIGN_REVIEW', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/DESIGN_REVIEW/review`, {
      method: 'PATCH',
      token: mentorToken,
      body: {
        status: 'CHANGES_REQUESTED',
        score: 75.0,
        feedback: 'Please refine mobile navigation drawer and adjust contrast ratios on primary buttons.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'DESIGN_REVIEW');
    assert.strictEqual(res.data.data.status, 'CHANGES_REQUESTED');
    assert.strictEqual(res.data.data.score, 75.0);
  });

  // Stage 3: MVP_DEMO
  it('POST /api/capstones/:id/stages/MVP_DEMO/submit - should allow Intern to submit MVP demo URL', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/MVP_DEMO/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        artifactUrl: 'https://staging-mvp.nvixion.io',
        notes: 'Core authentication, curriculum management, and user profiles functional.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'MVP_DEMO');
    assert.strictEqual(res.data.data.status, 'SUBMITTED');
  });

  it('PATCH /api/capstones/:id/stages/MVP_DEMO/review - should allow Reviewer to approve MVP demo', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/MVP_DEMO/review`, {
      method: 'PATCH',
      token: reviewerToken,
      body: {
        status: 'APPROVED',
        score: 91.0,
        feedback: 'MVP demo works smoothly. Clean API architecture and fast response times.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'MVP_DEMO');
    assert.strictEqual(res.data.data.status, 'APPROVED');
  });

  // Stage 4: MIDPOINT_REVIEW
  it('POST /api/capstones/:id/stages/MIDPOINT_REVIEW/submit - should allow Intern to submit Midpoint report', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/MIDPOINT_REVIEW/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        artifactUrl: 'https://docs.nvixion.io/reports/midpoint-review',
        notes: 'Midpoint report detailing burndown chart, test coverage, and backend integration status.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'MIDPOINT_REVIEW');
    assert.strictEqual(res.data.data.status, 'SUBMITTED');
  });

  it('PATCH /api/capstones/:id/stages/MIDPOINT_REVIEW/review - should allow Mentor to approve Midpoint review', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/MIDPOINT_REVIEW/review`, {
      method: 'PATCH',
      token: mentorToken,
      body: {
        status: 'APPROVED',
        score: 93.5,
        feedback: 'Great progress at midpoint. On schedule for final release.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'MIDPOINT_REVIEW');
    assert.strictEqual(res.data.data.status, 'APPROVED');
  });

  // Stage 5: FINAL_DEMO
  it('POST /api/capstones/:id/stages/FINAL_DEMO/submit - should allow Intern to submit Final production showcase', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/FINAL_DEMO/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        artifactUrl: 'https://nvixion-capstone.prod.nvixion.io',
        notes: 'Production deployment with full CI/CD, documentation, and zero critical vulnerabilities.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'FINAL_DEMO');
    assert.strictEqual(res.data.data.status, 'SUBMITTED');
  });

  it('PATCH /api/capstones/:id/stages/FINAL_DEMO/review - should allow Admin to approve Final demo with distinction score', async () => {
    const res = await request(`/capstones/${testCapstoneId}/stages/FINAL_DEMO/review`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        status: 'APPROVED',
        score: 98.0,
        feedback: 'Outstanding capstone delivery! Met all enterprise production requirements with high marks.',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.stage, 'FINAL_DEMO');
    assert.strictEqual(res.data.data.status, 'APPROVED');
    assert.strictEqual(res.data.data.score, 98.0);
  });

  it('GET /api/notifications - should confirm intern received capstone review update notifications', async () => {
    const res = await request('/notifications?type=REVIEW_UPDATE', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.notifications.length >= 1);
    const capstoneNotif = res.data.data.notifications.find((n) => n.metadata?.capstoneId === testCapstoneId);
    assert.ok(capstoneNotif, 'Intern should have received REVIEW_UPDATE notification for capstone stage');
  });

  it('POST /api/capstones - should allow Admin to manually create a new capstone workspace', async () => {
    const res = await request('/capstones', {
      method: 'POST',
      token: adminToken,
      body: {
        cohortId: sampleCohortId,
        title: 'Secondary Capstone Project Workspace',
        projectScope: 'Experimental high-throughput stream processing microservice cluster.',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.title, 'Secondary Capstone Project Workspace');
    assert.strictEqual(res.data.data.reviews.length, 5);

    // Clean up created capstone
    const delRes = await request(`/capstones/${res.data.data.id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.strictEqual(delRes.status, 200);
    assert.strictEqual(delRes.data.success, true);
  });
});

// 10. Advanced Features: Lessons, Assessments, Competencies & PDP
describe('10. Advanced Features: Lessons, Assessments, Competencies & PDP APIs', () => {
  let sampleQuizId;
  let sampleAssignmentId;
  let assignmentAttemptId;
  let samplePdpId;

  before(async () => {
    if (!testLessonId) {
      const lesson = await prisma.lesson.findFirst();
      if (lesson) testLessonId = lesson.id;
    }
    if (!testMilestoneId) {
      const milestone = await prisma.milestone.findFirst();
      if (milestone) testMilestoneId = milestone.id;
    }
  });

  // 10.1 Lesson Search, Versioning, Bookmarks & Comments
  it('GET /api/lessons?search=... - should search lessons by keyword in title and content', async () => {
    const res = await request('/lessons?search=Architecture', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
  });

  it('PATCH /api/lessons/:id - should increment version, record versionHistory, and update multimedia URLs', async () => {
    const res = await request(`/lessons/${testLessonId}`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        title: 'Microservices & Distributed Systems - Revised Edition',
        content: 'Updated curriculum content incorporating event-driven saga patterns and Kafka CDC.',
        videoUrl: 'https://cdn.nvixion.io/videos/microservices-deepdive.mp4',
        attachmentUrl: 'https://cdn.nvixion.io/docs/microservices-architecture-v2.pdf',
        isPublished: true,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.version, 2);
    assert.ok(Array.isArray(res.data.data.versionHistory));
    assert.strictEqual(res.data.data.versionHistory.length, 1);
    assert.strictEqual(res.data.data.videoUrl, 'https://cdn.nvixion.io/videos/microservices-deepdive.mp4');
    assert.strictEqual(res.data.data.attachmentUrl, 'https://cdn.nvixion.io/docs/microservices-architecture-v2.pdf');
  });

  it('POST /api/lessons/:id/bookmark - should toggle lesson bookmark for authenticated user', async () => {
    // 1. Add bookmark
    const addRes = await request(`/lessons/${testLessonId}/bookmark`, {
      method: 'POST',
      token: internToken,
    });
    assert.strictEqual(addRes.status, 201);
    assert.strictEqual(addRes.data.success, true);
    assert.strictEqual(addRes.data.data.isBookmarked, true);

    // 2. Verify in bookmark list
    const listRes = await request('/lessons/bookmarks/me', { token: internToken });
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.data.success, true);
    assert.ok(listRes.data.data.some((b) => b.lessonId === testLessonId));

    // 3. Remove bookmark
    const removeRes = await request(`/lessons/${testLessonId}/bookmark`, {
      method: 'POST',
      token: internToken,
    });
    assert.strictEqual(removeRes.status, 200);
    assert.strictEqual(removeRes.data.success, true);
    assert.strictEqual(removeRes.data.data.isBookmarked, false);
  });

  it('POST /api/lessons/:id/comments & GET /api/lessons/:id/comments - should post and retrieve lesson comments', async () => {
    const postRes = await request(`/lessons/${testLessonId}/comments`, {
      method: 'POST',
      token: internToken,
      body: {
        content: 'This lesson on outbox patterns was super insightful! Clear diagrams.',
      },
    });
    assert.strictEqual(postRes.status, 201);
    assert.strictEqual(postRes.data.success, true);
    assert.strictEqual(postRes.data.data.content, 'This lesson on outbox patterns was super insightful! Clear diagrams.');
    assert.ok(postRes.data.data.user);

    const getRes = await request(`/lessons/${testLessonId}/comments`, { token: internToken });
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.data.success, true);
    assert.ok(Array.isArray(getRes.data.data));
    assert.ok(getRes.data.data.some((c) => c.content.includes('outbox patterns')));
  });

  // 10.2 Assessments, Quizzes & Rubric Grading
  it('GET /api/assessments - should list assessments and strip correctAnswers for INTERN role', async () => {
    const res = await request('/assessments', { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.data.length >= 2);

    const quiz = res.data.data.find((a) => a.type === 'QUIZ');
    const assignment = res.data.data.find((a) => a.type === 'ASSIGNMENT');
    assert.ok(quiz);
    assert.ok(assignment);
    sampleQuizId = quiz.id;
    sampleAssignmentId = assignment.id;

    // Verify correctAnswers is stripped for intern
    quiz.questions.forEach((q) => {
      assert.strictEqual(q.correctAnswers, undefined, 'correctAnswers should not be exposed to intern');
    });
  });

  it('POST /api/assessments/:id/submit - should objectively auto-grade quiz questions with instant result', async () => {
    const res = await request(`/assessments/${sampleQuizId}/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        answers: {
          q1: 'Serializable',
          q2: ['GET', 'PUT', 'DELETE'],
        },
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.status, 'GRADED');
    assert.strictEqual(res.data.data.score, 100);
    assert.strictEqual(res.data.data.maxScore, 100);
    assert.ok(res.data.data.gradedAt);
  });

  it('POST /api/assessments/:id/submit - should queue assignment deliverable for rubric grading', async () => {
    const res = await request(`/assessments/${sampleAssignmentId}/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        fileUrl: 'https://github.com/nvixion/resilient-rate-limiter',
        notes: 'Implemented token-bucket with Lua scripts and test benches.',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.status, 'SUBMITTED');
    assert.strictEqual(res.data.data.fileUrl, 'https://github.com/nvixion/resilient-rate-limiter');
    assignmentAttemptId = res.data.data.id;
  });

  it('GET /api/assessments/submissions/queue - should retrieve pending assignment queue for reviewer', async () => {
    const res = await request('/assessments/submissions/queue', { token: reviewerToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.data.some((attempt) => attempt.id === assignmentAttemptId));
  });

  it('PATCH /api/assessments/attempts/:attemptId/grade - should evaluate attempt with rubric criterion scores', async () => {
    const res = await request(`/assessments/attempts/${assignmentAttemptId}/grade`, {
      method: 'PATCH',
      token: reviewerToken,
      body: {
        criterionScores: [
          { criterionId: 'crit-1', score: 38, feedback: 'Flawless Redis Lua script atomicity.' },
          { criterionId: 'crit-2', score: 29, feedback: 'P99 at 3.8ms under 10k RPS load.' },
          { criterionId: 'crit-3', score: 28, feedback: 'Fails open cleanly during network disconnects.' },
        ],
        mentorFeedback: 'Outstanding implementation of high-throughput rate limiting!',
        status: 'APPROVED',
      },
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.status, 'APPROVED');
    assert.strictEqual(res.data.data.score, 95);
    assert.strictEqual(res.data.data.criterionScores.length, 3);
  });

  it('GET /api/assessments/:id/attempts/me - should return user attempt history with graded results', async () => {
    const res = await request(`/assessments/${sampleAssignmentId}/attempts/me`, { token: internToken });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.length >= 1);
    assert.strictEqual(res.data.data[0].status, 'APPROVED');
  });

  // 10.3 Milestone Multi-Evidence & Sign-Off
  it('POST /api/milestones/:id/submit - should submit milestone with multi-evidence repo, design, and file URLs', async () => {
    const res = await request(`/milestones/${testMilestoneId}/submit`, {
      method: 'POST',
      token: internToken,
      body: {
        repoUrl: 'https://github.com/nvixion/saga-orchestrator',
        designUrl: 'https://figma.com/file/saga-spec',
        fileUrl: 'https://s3.nvixion.io/specs/architecture.pdf',
        notes: 'Multi-evidence deliverable including code repository, design specification, and architecture PDF.',
        version: 'v2.0',
      },
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.repoUrl, 'https://github.com/nvixion/saga-orchestrator');
    assert.strictEqual(res.data.data.designUrl, 'https://figma.com/file/saga-spec');
    assert.strictEqual(res.data.data.fileUrl, 'https://s3.nvixion.io/specs/architecture.pdf');
    assert.strictEqual(res.data.data.signOffStatus, 'PENDING');

    const newSubId = res.data.data.id;

    // Review with sign-off approval and verify reviewHistory
    const reviewRes = await request(`/milestones/submissions/${newSubId}/review`, {
      method: 'PATCH',
      token: reviewerToken,
      body: {
        signOffStatus: 'APPROVED',
        score: 96.0,
        feedback: 'Multi-evidence submission verified and approved across all criteria.',
      },
    });

    assert.strictEqual(reviewRes.status, 200);
    assert.strictEqual(reviewRes.data.success, true);
    assert.strictEqual(reviewRes.data.data.signOffStatus, 'APPROVED');
    assert.strictEqual(reviewRes.data.data.status, 'ACHIEVED');
    assert.ok(Array.isArray(reviewRes.data.data.reviewHistory));
    assert.strictEqual(reviewRes.data.data.reviewHistory.length, 1);
  });

  // 10.4 Competency Assessments
  it('POST /api/competencies & GET /api/competencies/me - should record competency evaluation and view progress', async () => {
    const postRes = await request('/competencies', {
      method: 'POST',
      token: mentorToken,
      body: {
        userId: internUserId,
        periodLabel: 'Sprint 1-2 Technical Evaluation',
        skills: [
          { skill: 'PostgreSQL Database Design', score: 90, maxScore: 100, notes: 'Solid indexing and schema design.' },
          { skill: 'Distributed Systems & API Architecture', score: 85, maxScore: 100, notes: 'Good use of idempotency keys.' },
          { skill: 'Test-Driven Development', score: 95, maxScore: 100, notes: 'Comprehensive unit & integration test coverage.' },
        ],
        overallScore: 90,
      },
    });

    assert.strictEqual(postRes.status, 201);
    assert.strictEqual(postRes.data.success, true);
    assert.strictEqual(postRes.data.data.periodLabel, 'Sprint 1-2 Technical Evaluation');
    assert.strictEqual(postRes.data.data.overallScore, 90);

    // Intern views their competency assessments
    const getRes = await request('/competencies/me', { token: internToken });
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.data.success, true);
    assert.ok(Array.isArray(getRes.data.data));
    assert.ok(getRes.data.data.some((c) => c.periodLabel === 'Sprint 1-2 Technical Evaluation'));

    // Mentor views intern's competency assessments
    const mentorGetRes = await request(`/competencies/user/${internUserId}`, { token: mentorToken });
    assert.strictEqual(mentorGetRes.status, 200);
    assert.strictEqual(mentorGetRes.data.success, true);
    assert.ok(mentorGetRes.data.data.length >= 1);
  });

  // 10.5 Personal Development Plans (PDP)
  it('POST /api/pdp, GET /api/pdp/me & PATCH /api/pdp/:id - should manage Personal Development Plan and goals', async () => {
    // 1. Create PDP
    const postRes = await request('/pdp', {
      method: 'POST',
      token: internToken,
      body: {
        title: 'Backend Engineering Career Acceleration Plan',
        targetRole: 'Senior Backend Engineer',
        goals: [
          {
            id: 'g1',
            title: 'Master Event-Driven Microservices with Kafka',
            category: 'Architecture',
            status: 'IN_PROGRESS',
            progress: 50,
          },
          {
            id: 'g2',
            title: 'Kubernetes CKAD Certification',
            category: 'DevOps',
            status: 'NOT_STARTED',
            progress: 0,
          },
        ],
      },
    });

    assert.strictEqual(postRes.status, 201);
    assert.strictEqual(postRes.data.success, true);
    assert.strictEqual(postRes.data.data.targetRole, 'Senior Backend Engineer');
    samplePdpId = postRes.data.data.id;

    // 2. Get user's PDP
    const getRes = await request('/pdp/me', { token: internToken });
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.data.success, true);
    assert.ok(getRes.data.data.some((p) => p.id === samplePdpId));

    // 3. Update PDP goals progress
    const patchRes = await request(`/pdp/${samplePdpId}`, {
      method: 'PATCH',
      token: internToken,
      body: {
        goals: [
          {
            id: 'g1',
            title: 'Master Event-Driven Microservices with Kafka',
            category: 'Architecture',
            status: 'COMPLETED',
            progress: 100,
          },
          {
            id: 'g2',
            title: 'Kubernetes CKAD Certification',
            category: 'DevOps',
            status: 'IN_PROGRESS',
            progress: 35,
          },
        ],
      },
    });

    assert.strictEqual(patchRes.status, 200);
    assert.strictEqual(patchRes.data.success, true);
    assert.strictEqual(patchRes.data.data.goals[0].status, 'COMPLETED');
    assert.strictEqual(patchRes.data.data.goals[1].progress, 35);
  });
});

// 11. Assessments Enhancements, Audit Logs, Role Matrix, Reviewer Overview & Performance Reports
describe('11. Assessments Enhancements, Audit Logs, Role Matrix, Reviewer Overview & Performance Reports', () => {
  let sampleTfQuizId;
  let testTargetUserId;

  before(async () => {
    const [adminLogin, mentorLogin, internLogin, reviewerLogin] = await Promise.all([
      request('/auth/login', { method: 'POST', body: { email: adminEmail, password: 'AdminPassword123!' } }),
      request('/auth/login', { method: 'POST', body: { email: mentorEmail, password: 'MentorPassword123!' } }),
      request('/auth/login', { method: 'POST', body: { email: internEmail, password: 'NewInternPassword123!' } }),
      request('/auth/login', { method: 'POST', body: { email: reviewerEmail, password: 'ReviewerPassword123!' } }),
    ]);
    if (adminLogin.data?.data?.accessToken) adminToken = adminLogin.data.data.accessToken;
    if (mentorLogin.data?.data?.accessToken) mentorToken = mentorLogin.data.data.accessToken;
    if (internLogin.data?.data?.accessToken) internToken = internLogin.data.data.accessToken;
    if (reviewerLogin.data?.data?.accessToken) reviewerToken = reviewerLogin.data.data.accessToken;

    if (!internUserId) {
      const meRes = await request('/users/me', { token: internToken });
      if (meRes.data?.data?.id) internUserId = meRes.data.data.id;
    }
    testTargetUserId = internUserId;
  });

  after(async () => {
    if (sampleTfQuizId) {
      await request(`/assessments/${sampleTfQuizId}`, { method: 'DELETE', token: adminToken });
    }
  });

  // 1. True/False Questions & Question Randomization
  describe('True/False Questions & Randomization (/api/assessments)', () => {
    it('POST /api/assessments - should allow Admin/Mentor to create a Quiz with TRUE_FALSE questions and randomizeQuestions: true', async () => {
      const res = await request('/assessments', {
        method: 'POST',
        token: adminToken,
        body: {
          title: 'Distributed Systems & Concurrency True/False Quiz',
          description: 'Assess consensus algorithms and thread safety.',
          type: 'QUIZ',
          durationMinutes: 15,
          maxAttempts: 3,
          randomizeQuestions: true,
          questions: [
            {
              id: 'tf-q1',
              prompt: 'Node.js executes JavaScript code single-threaded on the event loop.',
              type: 'TRUE_FALSE',
              options: ['True', 'False'],
              correctAnswers: ['True'],
              points: 50,
            },
            {
              id: 'tf-q2',
              prompt: 'PostgreSQL transactions are non-atomic by default.',
              type: 'TRUE_FALSE',
              options: ['True', 'False'],
              correctAnswers: ['False'],
              points: 50,
            },
          ],
        },
      });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.data.randomizeQuestions, true);
      assert.strictEqual(res.data.data.questions.length, 2);
      sampleTfQuizId = res.data.data.id;
    });

    it('GET /api/assessments/:id - should return randomized questions and strip correctAnswers for INTERN', async () => {
      const res = await request(`/assessments/${sampleTfQuizId}`, { token: internToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.data.questions.length, 2);

      // Verify correctAnswers stripped for intern
      assert.strictEqual(res.data.data.questions[0].correctAnswers, undefined);
      assert.strictEqual(res.data.data.questions[1].correctAnswers, undefined);

      // Verify randomizeQuestions is true and question IDs are returned
      assert.strictEqual(res.data.data.randomizeQuestions, true);
      const questionIds = res.data.data.questions.map((q) => q.id);
      assert.ok(questionIds.includes('tf-q1'));
      assert.ok(questionIds.includes('tf-q2'));
    });

    it('POST /api/assessments/:id/submit - should objectively auto-grade TRUE_FALSE questions with 100% score for correct answers', async () => {
      const res = await request(`/assessments/${sampleTfQuizId}/submit`, {
        method: 'POST',
        token: internToken,
        body: {
          answers: {
            'tf-q1': 'True',
            'tf-q2': 'False',
          },
        },
      });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.data.status, 'GRADED');
      assert.strictEqual(res.data.data.score, 100);
      assert.strictEqual(res.data.data.maxScore, 100);
      assert.ok(res.data.data.gradedAt);
    });

    it('POST /api/assessments/:id/submit - should accurately award partial credit for mixed TRUE_FALSE answers', async () => {
      const res = await request(`/assessments/${sampleTfQuizId}/submit`, {
        method: 'POST',
        token: internToken,
        body: {
          answers: {
            'tf-q1': 'False', // wrong
            'tf-q2': 'False', // correct
          },
        },
      });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.data.score, 50);
      assert.strictEqual(res.data.data.maxScore, 100);
    });
  });

  // 2. Audit Logs & Role / Permission Matrix
  describe('Audit Logs & Role Matrix (/api/audit-logs & /api/users/roles)', () => {
    it('GET /api/users/roles/matrix - should allow Admin to inspect system roles and permission matrix', async () => {
      const res = await request('/users/roles/matrix', { token: adminToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(Array.isArray(res.data.data.roles));
      assert.ok(res.data.data.roles.includes('ADMIN'));
      assert.ok(res.data.data.roles.includes('MENTOR'));
      assert.ok(res.data.data.roles.includes('REVIEWER'));
      assert.ok(res.data.data.roles.includes('INTERN'));
      assert.ok(res.data.data.matrix.ADMIN.length > 0);
      assert.ok(res.data.data.matrix.INTERN.length > 0);
    });

    it('PATCH /api/users/:id/role - should allow Admin to update user role and automatically create an AuditLog entry', async () => {
      const res = await request(`/users/${testTargetUserId}/role`, {
        method: 'PATCH',
        token: adminToken,
        body: {
          role: 'REVIEWER',
        },
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.data.role, 'REVIEWER');

      // Revert user back to INTERN
      const revertRes = await request(`/users/${testTargetUserId}/role`, {
        method: 'PATCH',
        token: adminToken,
        body: {
          role: 'INTERN',
        },
      });
      assert.strictEqual(revertRes.status, 200);
      assert.strictEqual(revertRes.data.data.role, 'INTERN');
    });

    it('GET /api/audit-logs - should allow Admin to list audit logs with pagination and actor context', async () => {
      const res = await request('/audit-logs?page=1&limit=20', { token: adminToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(Array.isArray(res.data.data));
      assert.ok(res.data.data.length >= 1);
      assert.ok(res.data.pagination);
      assert.ok(res.data.pagination.total >= 1);
      assert.ok(res.data.data[0].action);
      assert.ok(res.data.data[0].targetType);
      assert.ok(res.data.data[0].summary);
    });

    it('GET /api/audit-logs - should support filtering by action=ROLE_CHANGE', async () => {
      const res = await request('/audit-logs?action=ROLE_CHANGE', { token: adminToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(Array.isArray(res.data.data));
      assert.ok(res.data.data.length >= 1);
      assert.ok(res.data.data.every((log) => log.action === 'ROLE_CHANGE'));
    });

    it('GET /api/audit-logs - should support keyword search across audit summaries', async () => {
      const res = await request('/audit-logs?search=role', { token: adminToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(Array.isArray(res.data.data));
    });

    it('GET /api/audit-logs - should return 403 Forbidden when accessed by non-admin intern', async () => {
      const res = await request('/audit-logs', { token: internToken });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /Forbidden/i);
    });
  });

  // 3. Reviewer Inspection Overview
  describe('Reviewer Inspection Overview (/api/reviewers/overview)', () => {
    it('GET /api/reviewers/overview - should allow Reviewer, Mentor, and Admin to view intern directory with progress metrics', async () => {
      const res = await request('/reviewers/overview', { token: reviewerToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(res.data.data.summary);
      assert.ok(typeof res.data.data.summary.totalInterns === 'number');
      assert.ok(typeof res.data.data.summary.averageCohortProgress === 'number');
      assert.ok(Array.isArray(res.data.data.interns));

      if (res.data.data.interns.length > 0) {
        const intern = res.data.data.interns[0];
        assert.ok(intern.id);
        assert.ok(intern.fullName);
        assert.ok(intern.email);
        assert.ok(typeof intern.progressPercentage === 'number');
        assert.ok(intern.milestones);
        assert.ok(typeof intern.pendingReviewsCount === 'number');
      }
    });

    it('GET /api/reviewers/overview - should return 403 Forbidden for INTERN users', async () => {
      const res = await request('/reviewers/overview', { token: internToken });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /Forbidden/i);
    });
  });

  // 4. Cohort Performance Reports (JSON & CSV)
  describe('Cohort Performance Reports (/api/reports/cohorts)', () => {
    it('GET /api/reports/cohorts - should return JSON cohort-by-cohort and track-by-track performance metrics', async () => {
      const res = await request('/reports/cohorts', { token: adminToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(Array.isArray(res.data.data));

      if (res.data.data.length > 0) {
        const cohort = res.data.data[0];
        assert.ok(cohort.cohortId);
        assert.ok(cohort.cohortName);
        assert.ok(typeof cohort.enrolledInterns === 'number');
        assert.ok(typeof cohort.averageCurriculumProgress === 'number');
        assert.ok(typeof cohort.averageAssessmentScore === 'number');
        assert.ok(typeof cohort.milestoneCompletionRate === 'number');
        assert.ok(cohort.capstoneStageProgress);
        assert.ok(typeof cohort.capstoneStageProgress.totalStages === 'number');
        assert.ok(Array.isArray(cohort.tracks));
      }
    });

    it('GET /api/reports/cohorts?format=csv - should return downloadable CSV format report with appropriate headers', async () => {
      const res = await request('/reports/cohorts?format=csv', { token: mentorToken });
      assert.strictEqual(res.status, 200);
      assert.ok(res.headers['content-type'].includes('text/csv'));
      assert.ok(res.headers['content-disposition'].includes('attachment'));
      assert.ok(res.headers['content-disposition'].includes('cohort-performance-report.csv'));

      const csvString = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
      assert.ok(csvString.includes('Cohort Name,Track,Enrolled Interns,Average Progress (%)'));
    });

    it('GET /api/reports/cohorts - should return 403 Forbidden for INTERN users', async () => {
      const res = await request('/reports/cohorts', { token: internToken });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /Forbidden/i);
    });
  });
});

// 12. Google Sign-In & Single Primary Mentor Enforcement APIs
describe('12. Google Sign-In & Single Primary Mentor Enforcement APIs', () => {
  let createdGoogleUserId;
  let secondMentorId;
  let nonMentorUserId;

  before(async () => {
    const tryLogin = async (email, passwords) => {
      for (const pwd of passwords) {
        const res = await request('/auth/login', { method: 'POST', body: { email, password: pwd } });
        if (res.status === 200 && res.data?.data?.accessToken) {
          return res.data.data;
        }
      }
      return null;
    };

    let adminData = await tryLogin(adminEmail, ['AdminPassword123!']);
    if (!adminData) {
      const reg = await request('/auth/register', {
        method: 'POST',
        body: { email: adminEmail, password: 'AdminPassword123!', fullName: 'Admin User', role: 'ADMIN' },
      });
      adminData = reg.data?.data;
    }
    if (adminData?.accessToken) adminToken = adminData.accessToken;

    let mentorData = await tryLogin(mentorEmail, ['MentorPassword123!']);
    if (!mentorData) {
      const reg = await request('/auth/register', {
        method: 'POST',
        body: { email: mentorEmail, password: 'MentorPassword123!', fullName: 'Lead Mentor', role: 'MENTOR' },
      });
      mentorData = reg.data?.data;
    }
    if (mentorData?.accessToken) mentorToken = mentorData.accessToken;
    if (mentorData?.user?.id) mentorUserId = mentorData.user.id;

    let internData = await tryLogin(internEmail, [
      'BrandNewPassword123!',
      'UpdatedInternPassword123!',
      'NewInternPassword123!',
      'InternPassword123!',
    ]);
    if (!internData) {
      const reg = await request('/auth/register', {
        method: 'POST',
        body: { email: internEmail, password: 'BrandNewPassword123!', fullName: 'Intern Test User', role: 'INTERN' },
      });
      internData = reg.data?.data;
    }
    if (internData?.accessToken) internToken = internData.accessToken;
    if (internData?.user?.id) internUserId = internData.user.id;

    if (!internUserId && internToken) {
      const meRes = await request('/users/me', { token: internToken });
      if (meRes.data?.data?.id) internUserId = meRes.data.data.id;
    }
    if (!mentorUserId && mentorToken) {
      const meRes = await request('/users/me', { token: mentorToken });
      if (meRes.data?.data?.id) mentorUserId = meRes.data.data.id;
    }

    // Register a second mentor for reassignment verification
    const mentor2Res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: `second.mentor.${Date.now()}@nvixion.io`,
        password: 'Password123!',
        fullName: 'Second Lead Mentor',
        role: 'MENTOR',
      },
    });
    if (mentor2Res.data?.data?.user?.id) {
      secondMentorId = mentor2Res.data.data.user.id;
    }

    // Register a non-mentor user (INTERN) to test rejection
    const nonMentorRes = await request('/auth/register', {
      method: 'POST',
      body: {
        email: `regular.intern.${Date.now()}@nvixion.io`,
        password: 'Password123!',
        fullName: 'Regular Intern Candidate',
        role: 'INTERN',
      },
    });
    if (nonMentorRes.data?.data?.user?.id) {
      nonMentorUserId = nonMentorRes.data.data.user.id;
    }
  });

  after(async () => {
    if (createdGoogleUserId) {
      await request(`/users/${createdGoogleUserId}`, { method: 'DELETE', token: adminToken });
    }
    if (secondMentorId) {
      await request(`/users/${secondMentorId}`, { method: 'DELETE', token: adminToken });
    }
    if (nonMentorUserId) {
      await request(`/users/${nonMentorUserId}`, { method: 'DELETE', token: adminToken });
    }
  });

  // 1. Google Sign-In Authentication (/api/auth/google)
  describe('Google Sign-In Authentication (/api/auth/google)', () => {
    const linkedGoogleId = `google-oauth2|intern-link-${Date.now()}`;

    it('POST /api/auth/google - should register a new active INTERN user when account does not exist', async () => {
      const newGoogleEmail = `google.intern.${Date.now()}@nvixion.io`;
      const res = await request('/auth/google', {
        method: 'POST',
        body: {
          email: newGoogleEmail,
          googleId: `google-oauth2|${Date.now()}`,
          fullName: 'Google Test Intern',
          avatarUrl: 'https://lh3.googleusercontent.com/a/google-avatar',
        },
      });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.success, true);
      assert.ok(res.data.data.accessToken);
      assert.ok(res.data.data.refreshToken);
      assert.strictEqual(res.data.data.user.email, newGoogleEmail);
      assert.strictEqual(res.data.data.user.role, 'INTERN');
      assert.strictEqual(res.data.data.user.authProvider, 'GOOGLE');
      assert.strictEqual(res.data.data.user.isVerified, true);
      createdGoogleUserId = res.data.data.user.id;
    });

    it('POST /api/auth/google - should link googleId to existing user account and preserve role & progress', async () => {
      const res = await request('/auth/google', {
        method: 'POST',
        body: {
          email: internEmail,
          googleId: linkedGoogleId,
          fullName: 'Intern Linked Account',
        },
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(res.data.data.accessToken);
      assert.ok(res.data.data.refreshToken);
      assert.strictEqual(res.data.data.user.email, internEmail);
      assert.strictEqual(res.data.data.user.role, 'INTERN');
      assert.strictEqual(res.data.data.user.googleId, linkedGoogleId);
    });

    it('POST /api/auth/google - should authenticate existing user by googleId directly', async () => {
      const res = await request('/auth/google', {
        method: 'POST',
        body: {
          googleId: linkedGoogleId,
          email: internEmail,
        },
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(res.data.data.accessToken);
      assert.strictEqual(res.data.data.user.googleId, linkedGoogleId);
    });

    it('POST /api/auth/google - should reject request without valid Google credentials with 400', async () => {
      const res = await request('/auth/google', {
        method: 'POST',
        body: {},
      });

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /Validation failed/i);
    });
  });

  // 2. Single Primary Mentor Enforcement (/api/users/:id/assign)
  describe('Single Primary Mentor Enforcement (/api/users/:id/assign)', () => {
    it('PATCH /api/users/:id/assign - should allow Admin to assign a valid MENTOR as single primary mentor', async () => {
      const res = await request(`/users/${internUserId}/assign`, {
        method: 'PATCH',
        token: adminToken,
        body: {
          primaryMentorId: mentorUserId,
        },
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.data.primaryMentorId, mentorUserId);
      assert.ok(res.data.data.primaryMentor);
      assert.strictEqual(res.data.data.primaryMentor.id, mentorUserId);
      assert.strictEqual(res.data.data.primaryMentor.role, 'MENTOR');
    });

    it('PATCH /api/users/:id/assign - should cleanly overwrite single primary mentor on reassignment (never multiple)', async () => {
      const res = await request(`/users/${internUserId}/assign`, {
        method: 'PATCH',
        token: adminToken,
        body: {
          primaryMentorId: secondMentorId,
        },
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      // Strictly one primary mentor: old mentor was replaced by new mentor
      assert.strictEqual(res.data.data.primaryMentorId, secondMentorId);
      assert.strictEqual(res.data.data.primaryMentor.id, secondMentorId);
    });

    it('PATCH /api/users/:id/assign - should reject assigning non-MENTOR user as primary mentor with 400 Bad Request', async () => {
      const res = await request(`/users/${internUserId}/assign`, {
        method: 'PATCH',
        token: adminToken,
        body: {
          primaryMentorId: nonMentorUserId,
        },
      });

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /Only users with the MENTOR role/i);
    });

    it('PATCH /api/users/:id/assign - should reject assigning a non-existent mentor UUID with 404', async () => {
      const res = await request(`/users/${internUserId}/assign`, {
        method: 'PATCH',
        token: adminToken,
        body: {
          primaryMentorId: '00000000-0000-0000-0000-000000000000',
        },
      });

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /not found/i);
    });

    it('PATCH /api/users/:id/assign - should reject user assigning themselves as their own mentor with 400', async () => {
      const res = await request(`/users/${mentorUserId}/assign`, {
        method: 'PATCH',
        token: adminToken,
        body: {
          primaryMentorId: mentorUserId,
        },
      });

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.data.success, false);
      assert.match(res.data.message, /User cannot be their own mentor/i);
    });
  });
});
