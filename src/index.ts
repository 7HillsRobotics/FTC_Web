
import { OAuthClient } from './oauth';

interface Env {
  GITHUB_OAUTH_SECRET: string;
  GITHUB_REPO_PRIVATE?: string;
}

const CLIENT_ID = 'Ov23lisVY9RBQ3H6XZ5R';

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);

  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const createOAuth = (env: Env) => {
  return new OAuthClient({
    id: CLIENT_ID,
    secret: env.GITHUB_OAUTH_SECRET,
    target: {
      tokenHost: 'https://github.com',
      tokenPath: '/login/oauth/access_token',
      authorizePath: '/login/oauth/authorize',
    },
  });
};

const handleAuth = async (url: URL, env: Env): Promise<Response> => {
  const provider = url.searchParams.get('provider');

  if (provider !== 'github') {
    return new Response('Invalid provider', { status: 400 });
  }

  const repoIsPrivate =
    env.GITHUB_REPO_PRIVATE !== undefined &&
    env.GITHUB_REPO_PRIVATE !== '0';

  const repoScope = repoIsPrivate ? 'repo,user' : 'public_repo,user';

  const callbackURL =
    `https://${url.hostname}/callback?provider=github`;

  const authorizationUrl = new URL(
    'https://github.com/login/oauth/authorize'
  );

  authorizationUrl.searchParams.set('client_id', CLIENT_ID);
  authorizationUrl.searchParams.set('redirect_uri', callbackURL);
  authorizationUrl.searchParams.set('scope', repoScope);
  authorizationUrl.searchParams.set('state', randomHex(4));

  return Response.redirect(authorizationUrl.toString(), 302);
};

const callbackScriptResponse = (
  status: string,
  token: string
): Response => {
  return new Response(
    `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Decap CMS Authorization</title>
</head>
<body>
  <p>Authorizing Decap...</p>

  <script>
    const status = ${JSON.stringify(status)};
    const token = ${JSON.stringify(token)};

    const receiveMessage = (message) => {
      if (!window.opener) return;

      window.opener.postMessage(
        'authorization:github:' + status + ':' +
        JSON.stringify({ token }),
        message.origin
      );

      window.removeEventListener('message', receiveMessage);
    };

    if (window.opener) {
      window.addEventListener('message', receiveMessage, false);
      window.opener.postMessage('authorizing:github', '*');
    }
  </script>
</body>
</html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
};

const handleCallback = async (
  url: URL,
  env: Env
): Promise<Response> => {
  const provider = url.searchParams.get('provider');

  if (provider !== 'github') {
    return new Response('Invalid provider', { status: 400 });
  }

  const code = url.searchParams.get('code');

  if (!code) {
    const githubError =
      url.searchParams.get('error_description') ||
      url.searchParams.get('error');

    return new Response(
      githubError
        ? `GitHub authorization error: ${githubError}`
        : 'Missing authorization code.',
      { status: 400 }
    );
  }

  if (!env.GITHUB_OAUTH_SECRET) {
    return new Response(
      'GitHub OAuth secret is not configured.',
      { status: 500 }
    );
  }

  try {
    const oauth = createOAuth(env);

    const callbackURL =
      `https://${url.hostname}/callback?provider=github`;

    const accessToken = await oauth.getToken({
      code,
      redirect_uri: callbackURL,
    });

    return callbackScriptResponse('success', accessToken);

  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error);

    console.error('GitHub OAuth callback failed:', message);

    return new Response(
      `GitHub authorization failed: ${message}`,
      {
        status: 500,
        headers: {
          'Content-Type': 'text/plain',
          'Cache-Control': 'no-store',
        },
      }
    );
  }
};

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    console.log(`Request received: ${url.pathname}`);

    if (url.pathname === '/auth') {
      return handleAuth(url, env);
    }

    if (url.pathname === '/callback') {
      return handleCallback(url, env);
    }

    return new Response('Decap OAuth Proxy is running.', {
      status: 200,
      headers: {
        'Content-Type': 'text/plain',
      },
    });
  },
};
