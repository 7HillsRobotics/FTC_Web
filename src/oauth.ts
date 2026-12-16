
export type OAuthConfig = {
	id: string;
	secret: string;
	target: {
		tokenHost: string;
		tokenPath: string;
		authorizePath: string;
	};
};

type TokenResponse = {
	access_token?: string;
	error?: string;
	error_description?: string;
};

export class OAuthClient {
	private clientConfig: OAuthConfig;

	constructor(config: OAuthConfig) {
		this.clientConfig = config;
	}

	authorizeURL(options: {
		redirect_uri: string;
		scope: string;
		state: string;
	}): string {
		const { clientConfig } = this;
		const { tokenHost, authorizePath } = clientConfig.target;
		const { redirect_uri, scope, state } = options;

		const params = new URLSearchParams({
			response_type: 'code',
			client_id: clientConfig.id,
			redirect_uri,
			scope,
			state,
		});

		return `${tokenHost}${authorizePath}?${params.toString()}`;
	}

	async getToken(options: {
		code: string;
		redirect_uri: string;
	}): Promise<string> {
		const { clientConfig } = this;
		const { tokenHost, tokenPath } = clientConfig.target;
		const { code, redirect_uri } = options;

		const body = new URLSearchParams({
			client_id: clientConfig.id,
			client_secret: clientConfig.secret,
			code,
			redirect_uri,
		});

		const response = await fetch(`${tokenHost}${tokenPath}`, {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: body.toString(),
		});

		const responseText = await response.text();

		let json: TokenResponse;

		try {
			json = JSON.parse(responseText) as TokenResponse;
		} catch {
			throw new Error(
				`GitHub returned an unexpected response (HTTP ${response.status}).`
			);
		}

		if (!response.ok || !json.access_token) {
			throw new Error(
				json.error_description ||
				json.error ||
				`GitHub token exchange failed with HTTP ${response.status}.`
			);
		}

		return json.access_token;
	}
}
