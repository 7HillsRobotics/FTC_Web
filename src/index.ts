
import { OAuthClient } from './oauth';

interface Env {
	GITHUB_OAUTH_ID: string;
	GITHUB_OAUTH_SECRET: string;
	GITHUB_REPO_PRIVATE?: string;
}

const CALLBACK_URL =
	'https://seven-hills-decap-proxy.boymeash29.workers.dev/callback';

function randomHex(bytes: number): string {
	const buf = new Uint8Array(bytes);
	crypto.getRandomValues(buf);

	return Array.from(buf)
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

const createOAuth = (env: Env) => {
	return new OAuthClient({
		id: env.GITHUB_OAUTH_ID,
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

	if (!env.GITHUB_OAUTH_ID || !env.GITHUB_OAUTH_SECRET) {
		return new Response('GitHub OAuth credentials are not configured.', {
			status: 500,
		});
	}

	const repoIsPrivate =
		env.GITHUB_REPO_PRIVATE !== undefined &&
		env.GITHUB_REPO_PRIVATE !== '0';

	const repoScope = repoIsPrivate ? 'repo,user' : 'public_repo,user';

	const authorizationUri = new URL(
		'https://github.com/login/oauth/authorize'
	);

	authorizationUri.searchParams.set('response_type', 'code');
	authorizationUri.searchParams.set('client_id', env.GITHUB_OAUTH_ID);
	authorizationUri.searchParams.set('redirect_uri', CALLBACK_URL);
	authorizationUri.searchParams.set('scope', repoScope);
	authorizationUri.searchParams.set('state', randomHex(16));

	return Response.redirect(authorizationUri.toString(), 302);
};

const callbackScriptResponse = (
	status: string,
	token: string = '',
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

		if (window.opener) {
			window.opener.postMessage(
				'authorization:github:' + status + ':' + JSON.stringify({ token }),
				'*'
			);
		}

		window.close();
	</script>
</body>
</html>`,
		{
			headers: {
				'Content-Type': 'text/html; charset=utf-8',
				'Cache-Control': 'no-store',
			},
		},
	);
};

const handleCallback = async (
	url: URL,
	env: Env,
): Promise<Response> => {
	const provider = url.searchParams.get('provider');

	if (provider && provider !== 'github') {
		return new Response('Invalid provider', { status: 400 });
	}

	const code = url.searchParams.get('code');

	if (!code) {
		return new Response('Missing authorization code.', { status: 400 });
	}

	if (!env.GITHUB_OAUTH_ID || !env.GITHUB_OAUTH_SECRET) {
		return new Response('GitHub OAuth credentials are not configured.', {
			status: 500,
		});
	}

	try {
		const oauth2 = createOAuth(env);

		const accessToken = await oauth2.getToken({
			code,
			redirect_uri: CALLBACK_URL,
		});

		if (!accessToken) {
			return new Response('GitHub did not return an access token.', {
				status: 401,
			});
		}

		return callbackScriptResponse('success', accessToken);
	} catch (error) {
		console.error('GitHub OAuth callback failed:', error);

		return new Response('GitHub authorization failed. Please try again.', {
			status: 500,
		});
	}
};

export default {
	async fetch(
		request: Request,
		env: Env,
		_ctx: ExecutionContext,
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
