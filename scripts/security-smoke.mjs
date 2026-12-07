import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

const BASE = 'http://localhost:4000/api/v1';

const suffix = randomBytes(4).toString('hex');
const password = `SoulSync!${randomBytes(12).toString('hex')}Aa1`;

let passed = 0;
let owner;
let visitor;
let playlistId;

async function request(
  path,
  {
    method = 'GET',
    token,
    body,
    cookie,
    expected = [200],
  } = {},
) {
  const headers = {
    Accept: 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (cookie) {
    headers.Cookie = cookie;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

  assert.ok(
    expected.includes(response.status),
    `${method} ${path}: expected ${expected.join('/')}, got ${response.status}`,
  );

  const text = await response.text();

  let data;

  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }

  const cookies = response.headers.getSetCookie();

  const refreshCookie = cookies
    .find(value => value.startsWith('soulsync_refresh='))
    ?.split(';')[0];

  return {
    data,
    cookie: refreshCookie,
    rawCookies: cookies,
  };
}

async function check(name, operation) {
  await operation();
  passed++;

  console.log(`[PASS] ${name}`);
}

async function register(role) {
  const username = `sec_${role}_${suffix}`;
  const email = `${username}@example.com`;

  const result = await request('/auth/register', {
    method: 'POST',
    body: {
      username,
      email,
      password,
      displayName: `Security ${role}`,
    },
    expected: [200, 201],
  });

  assert.ok(result.data?.accessToken);

  return {
    username,
    email,
    token: result.data.accessToken,
  };
}

try {
  await check('Reject unauthenticated profile access', async () => {
    await request('/users/me', {
      expected: [401],
    });
  });

  await check('Reject unauthenticated playlist creation', async () => {
    await request('/playlists', {
      method: 'POST',
      body: { name: 'Unauthorized playlist' },
      expected: [401],
    });
  });

  await check('Reject unauthenticated catalog import', async () => {
    await request('/music/external/import', {
      method: 'POST',
      body: {
        type: 'artist',
        mbid: '11111111-1111-4111-8111-111111111111',
      },
      expected: [401],
    });
  });

  await check('Reject unauthenticated Spotify connection', async () => {
    await request('/integrations/spotify/connect', {
      method: 'POST',
      expected: [401],
    });
  });

  await check('Register isolated test accounts', async () => {
    owner = await register('owner');
    visitor = await register('visitor');
  });

  await check('Reject duplicate registration', async () => {
    await request('/auth/register', {
      method: 'POST',
      body: {
        username: owner.username,
        email: owner.email,
        password,
        displayName: 'Duplicate',
      },
      expected: [409],
    });
  });

  await check('Reject invalid login credentials', async () => {
    await request('/auth/login', {
      method: 'POST',
      body: {
        email: owner.email,
        password: 'InvalidPassword123!',
      },
      expected: [401],
    });
  });

  await check('Authenticate with a valid password', async () => {
    const result = await request('/auth/login', {
      method: 'POST',
      body: {
        email: owner.email,
        password,
      },
      expected: [200, 201],
    });

    assert.ok(result.data?.accessToken);
    assert.ok(result.cookie);

    owner.token = result.data.accessToken;
    owner.cookie = result.cookie;

    const refresh = result.rawCookies.find(
      value => value.startsWith('soulsync_refresh='),
    );

    assert.match(refresh, /HttpOnly/i);
  });

  await check('Reject forged access tokens', async () => {
    await request('/users/me', {
      token: 'invalid.jwt.signature',
      expected: [401],
    });
  });

  await check('Keep private profiles inaccessible', async () => {
    await request('/users/me', {
      method: 'PATCH',
      token: owner.token,
      body: { isPublic: false },
    });

    await request(`/users/${owner.username}`, {
      token: visitor.token,
      expected: [403, 404],
    });

    await request(`/profiles/${owner.username}`, {
      token: visitor.token,
      expected: [403, 404],
    });
  });

  await check('Reject unauthorized profile fields', async () => {
    await request('/users/me', {
      method: 'PATCH',
      token: owner.token,
      body: {
        role: 'ADMIN',
      },
      expected: [400],
    });
  });

  await check('Reject invalid MusicBrainz identifiers', async () => {
    await request('/music/external/import', {
      method: 'POST',
      token: owner.token,
      body: {
        type: 'artist',
        mbid: 'invalid-id',
      },
      expected: [400],
    });
  });

  await check('Reject invalid catalog search types', async () => {
    await request(
      '/music/external/search?q=Yeat&type=invalid',
      {
        token: owner.token,
        expected: [400],
      },
    );
  });

  await check('Save and retrieve music preferences', async () => {
    const catalog = await request(
      '/music/genres?limit=1',
      { token: owner.token },
    );

    const genre = catalog.data?.items?.[0];

    assert.ok(genre?.id, 'Expected a populated genre catalog');

    await request('/profiles/me/genres', {
      method: 'PUT',
      token: owner.token,
      body: {
        items: [{
          id: genre.id,
          weight: 0.8,
        }],
      },
    });

    const profile = await request('/profiles/me', {
      token: owner.token,
    });

    assert.ok(
      profile.data.genres.some(
        item => item.genre.id === genre.id,
      ),
    );
  });

  await check('Create a private playlist', async () => {
    const result = await request('/playlists', {
      method: 'POST',
      token: owner.token,
      body: {
        name: `Security test ${suffix}`,
        visibility: 'PRIVATE',
      },
      expected: [200, 201],
    });

    playlistId = result.data?.id;
    assert.ok(playlistId);
  });

  await check('Prevent access to another private playlist', async () => {
    await request(`/playlists/${playlistId}`, {
      token: visitor.token,
      expected: [403, 404],
    });
  });

  await check('Prevent unauthorized playlist updates', async () => {
    await request(`/playlists/${playlistId}`, {
      method: 'PATCH',
      token: visitor.token,
      body: {
        name: 'Unauthorized edit',
      },
      expected: [403, 404],
    });
  });

  await check('Prevent unauthorized cover removal', async () => {
    await request(`/playlists/${playlistId}/cover`, {
      method: 'DELETE',
      token: visitor.token,
      expected: [403, 404],
    });
  });

  await check('Prevent unauthorized playlist deletion', async () => {
    await request(`/playlists/${playlistId}`, {
      method: 'DELETE',
      token: visitor.token,
      expected: [403, 404],
    });
  });

  await check('Allow the owner to delete their playlist', async () => {
    await request(`/playlists/${playlistId}`, {
      method: 'DELETE',
      token: owner.token,
      expected: [200, 204],
    });

    playlistId = undefined;
  });

  await check('Rotate refresh tokens', async () => {
    const result = await request('/auth/refresh', {
      method: 'POST',
      cookie: owner.cookie,
      expected: [200, 201],
    });

    assert.ok(result.data?.accessToken);
    assert.ok(result.cookie);
    assert.notEqual(result.cookie, owner.cookie);

    owner.token = result.data.accessToken;
    owner.cookie = result.cookie;
  });

  await check('Invalidate refresh session on logout', async () => {
    await request('/auth/logout', {
      method: 'POST',
      token: owner.token,
      cookie: owner.cookie,
      expected: [200, 204],
    });

    await request('/auth/refresh', {
      method: 'POST',
      cookie: owner.cookie,
      expected: [401],
    });
  });

  console.log(`\nSUCCESS: ${passed} HTTP checks passed.`);
} catch (error) {
  console.error(`\nFAILED after ${passed} checks.`);
  console.error(error instanceof Error ? error.message : 'Unknown error');

  process.exitCode = 1;
} finally {
  if (playlistId && owner) {
    try {
      await request(`/playlists/${playlistId}`, {
        method: 'DELETE',
        token: owner.token,
        expected: [200, 204, 404],
      });
    } catch {
      console.log('Temporary playlist requires manual cleanup.');
    }
  }

  console.log(`Test account prefix: sec_*_${suffix}`);
}