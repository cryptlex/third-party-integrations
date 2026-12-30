import type { paths } from '@cryptlex/web-api-types/production';
import { decode } from 'hono/jwt';
import createClient, { Middleware } from 'openapi-fetch';

/**
 * @param accessToken Cryptlex Access Token
 * @returns The ID of the account the token belongs to, or undefined if the token can't be decoded.
 */
function getAccountId(accessToken: string): string | undefined {
    try {
        const accountId = decode(accessToken).payload['tenantid'];
        return typeof accountId === 'string' ? accountId : undefined;
    } catch {
        // Leave it to the Web API to reject a malformed token.
        return undefined;
    }
}

/**
 * @param accessToken Cryptlex Access Token
 * @returns openapi-fetch middleware for setting the Authorization and Cryptlex-Account-Id headers.
 */
export function getAuthMiddleware(accessToken: string): Middleware {
    const accountId = getAccountId(accessToken);
    return {
        async onRequest({ request }) {
            request.headers.set("Authorization", `Bearer ${accessToken}`);
            if (accountId) request.headers.set("Cryptlex-Account-Id", accountId);
            return request;
        },
    } satisfies Middleware;
}

// This is only here for the type, instantiate a client as per the use case in the correct env. 
const CtlxClient = createClient<paths>();
export type CtlxClientType = typeof CtlxClient;