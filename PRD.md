# Universal Downloader Product Requirements Document

## 1. Purpose

Universal Downloader is a backend-only media metadata and download-link extraction service. A client supplies a public URL from a supported platform. The service delegates the URL to a platform-specific provider integration and returns the provider result, which may contain titles, thumbnails, media variants, and direct download URLs.

The product exposes the same capability through two transport mechanisms:

- HTTP REST endpoints for request-response clients.
- Socket.IO events for clients that need persistent, bidirectional communication, including processes running on the same server or private network.

This document describes the externally observable product behavior and the implementation boundaries that must be preserved when rewriting the service in another programming language or framework.

## 2. Product Scope

### In scope

- Receive a supported social-media or media URL.
- Retrieve media information and download links through platform-specific integrations.
- Return JSON-compatible results and errors.
- Support both HTTP and Socket.IO clients concurrently on the same listener.
- Provide a password-only admin dashboard for API token management.
- Authorize backend HTTP and Socket.IO requests with issued API tokens.
- Persist API-token metadata and admin sessions in SQLite.
- Preserve the supported platform names and endpoint paths in Section 4.1.

### Out of scope

- Hosting media files or proxying media downloads.
- Multi-user accounts, roles, self-service password reset, billing, or quotas.
- Persisting jobs, media metadata, or request history.
- A public browser UI or upload API; the browser interface is limited to the password-protected admin dashboard.
- A background queue.
- Guaranteeing that third-party downloader providers remain available or unchanged.

## 3. Primary Users and Use Cases

### API consumer

A web application, bot, script, or service sends a public media URL and receives platform-specific download metadata through HTTP.

### Socket client

A local process, desktop application, bot, or server-side client maintains a Socket.IO connection, submits download requests without repeatedly creating HTTP connections, and receives a callback and/or an event with the result.

### Maintainer performing a rewrite

An engineer or AI migrates the service to another language while retaining the REST paths, Socket.IO event contract, validation behavior, error envelope, platform support, and provider-adapter boundaries.

## 4. Functional Requirements

### FR-1: Supported platforms

The service must support these canonical platform identifiers:

| Platform identifier | HTTP path prefix | Full HTTP endpoint |
| --- | --- | --- |
| `bluesky` | `/api/bluesky` | `GET /api/bluesky/download` |
| `capcut` | `/api/capcut` | `GET /api/capcut/download` |
| `dailymotion` | `/api/dailymotion` | `GET /api/dailymotion/download` |
| `douyin` | `/api/douyin` | `GET /api/douyin/download` |
| `kuaishou` | `/api/kuaishou` | `GET /api/kuaishou/download` |
| `linkedin` | `/api/linkedin` | `GET /api/linkedin/download` |
| `meta` | `/api/meta` | `GET /api/meta/download` |
| `pinterest` | `/api/pinterest` | `GET /api/pinterest/download` |
| `reddit` | `/api/reddit` | `GET /api/reddit/download` |
| `snapchat` | `/api/snapchat` | `GET /api/snapchat/download` |
| `soundcloud` | `/api/soundcloud` | `GET /api/soundcloud/download` |
| `spotify` | `/api/spotify` | `GET /api/spotify/download` |
| `terabox` | `/api/terabox` | `GET /api/terabox/download` |
| `threads` | `/api/threads` | `GET /api/threads/download` |
| `tiktok` | `/api/tiktok` | `GET /api/tiktok/download` |
| `tumblr` | `/api/tumblr` | `GET /api/tumblr/download` |
| `twitter` | `/api/twitter` | `GET /api/twitter/download` |
| `youtube` | `/api/youtube` | `GET /api/youtube/download` |

`meta` represents both Facebook and Instagram.

### FR-2: HTTP API authentication

Every endpoint under `/api/*` must require an active API token. The service must accept either of these credentials:

```http
Authorization: Bearer <api-token>
```

```http
X-API-Token: <api-token>
```

Missing, malformed, revoked, or unknown tokens must receive HTTP 401:

```json
{
  "success": false,
  "error": "A valid API token is required."
}
```

The root discovery endpoint and all admin routes are not protected by this API-token middleware. Admin routes use the session authentication in FR-5.

### FR-3: HTTP download request

Every endpoint in Section 4.1 must:

1. Accept only the `GET` method.
2. Require successful authentication according to FR-2.
3. Accept the source URL in the required `url` query parameter.
4. Call the platform adapter with that URL.
5. Return a JSON success envelope when the adapter completes successfully:

```json
{
  "success": true,
  "data": "<platform-specific result>"
}
```

6. Return an error when the URL is absent or adapter processing fails. Existing endpoints are not fully uniform for a missing `url`; a compatibility rewrite should preserve the current endpoint behavior where practical and standardize new behavior only through a documented versioned API.

Common current error shapes are:

```json
{
  "success": false,
  "error": "<message>"
}
```

or, for a few missing-parameter paths:

```json
{
  "error": "Missing 'url' query parameter."
}
```

### FR-4: Root discovery endpoint

`GET /` must return HTTP 200 and JSON identifying that the service is running. It must include:

- `success: true`
- `author`
- `contact`
- `message`
- `dashboard`: the admin dashboard path (`/admin`)
- `authentication`: HTTP and Socket.IO credential instructions
- `endpoints`: the platform path prefixes
- `socket`: documentation for the socket event, including `download`, the `{ platform, url }` payload, and the result/error event names

The exact author/contact values are informational, not part of the downloader business logic. Preserve the property names for compatibility.

### FR-5: Admin dashboard and session authentication

The service must provide a lightweight HTML admin interface with no client-side framework requirement.

| Route | Method | Behavior |
| --- | --- | --- |
| `/admin/login` | `GET` | Render the password-only login form. Authenticated sessions redirect to `/admin`. |
| `/admin/login` | `POST` | Validate `password` against `INITIAL_PASSWORD`; create an admin session on success. |
| `/admin` | `GET` | Require an admin session and render token-management controls. |
| `/admin/tokens` | `POST` | Require an admin session; create an API token from a 1-100 character `name`. |
| `/admin/tokens/:id/revoke` | `POST` | Require an admin session; revoke the selected active token. |
| `/admin/logout` | `POST` | Require an admin session; terminate it and clear the session cookie. |

`INITIAL_PASSWORD` and `SECRET_KEY` are required environment variables. Password comparison must be timing-safe. Session cookies must be HTTP-only, use `SameSite=Lax`, apply `Secure` when `NODE_ENV=production`, and expire according to `ADMIN_SESSION_TTL_HOURS` (default: 12 hours; valid range: 1-168).

The dashboard must show token name, non-sensitive token prefix, creation time, last-used time, and revoked/active status. A newly generated plaintext token must be shown exactly once. Persist only a cryptographic token hash; never expose or store the plaintext token after creation.

### FR-6: HTTP routing failures

Requests that do not match a defined HTTP route must return HTTP 404:

```json
{
  "success": false,
  "error": "Endpoint not found"
}
```

Unexpected unhandled HTTP errors must return HTTP 500:

```json
{
  "success": false,
  "error": "Internal Server Error"
}
```

### FR-7: Socket connection

The service must expose a Socket.IO-compatible endpoint on the same host and TCP port as the HTTP server. It must permit cross-origin connections for `GET` and `POST` transport requests, matching the current configurable CORS behavior.

A client must provide an active API token in the Socket.IO handshake:

```javascript
io("http://localhost:3000", {
  auth: { token: "<api-token>" }
});
```

A missing, revoked, or unknown token must reject the connection with `A valid API token is required.` before any `download` event is processed. On connection, the server may log the socket identifier. Logging must not change the client protocol.

### FR-8: Socket download request

A connected client requests a download by emitting `download` with this payload:

```json
{
  "platform": "youtube",
  "url": "https://example.com/media"
}
```

- `platform` is required, case-insensitive, and must resolve to a canonical identifier in Section 4.1.
- `url` is required and is passed unchanged to the selected platform adapter.
- The client may supply an acknowledgement callback.

On success, the server must both call the acknowledgement callback when supplied and emit `download:result` to the requesting socket:

```json
{
  "success": true,
  "data": "<platform-specific result>"
}
```

On failure, the server must both call the acknowledgement callback when supplied and emit `download:error` to the requesting socket:

```json
{
  "success": false,
  "error": "<human-readable message>"
}
```

For missing fields, the error message is `Missing 'platform' or 'url'`. For unknown platforms, the error message is `Unsupported platform: <submitted value>`.

Results must be emitted only to the requesting socket, not broadcast to other clients.

### FR-9: Socket disconnect

The server must accept normal Socket.IO disconnects without affecting other connections or interrupting in-flight independent requests.

## 5. Public Contract Examples

### HTTP

```http
GET /api/youtube/download?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Dexample HTTP/1.1
Host: localhost:3000
Authorization: Bearer <api-token>
```

```json
{
  "success": true,
  "data": {
    "type": "video",
    "url": "https://www.youtube.com/watch?v=example",
    "title": "Example title",
    "thumbnail": "https://...",
    "duration": "...",
    "videos": [],
    "audios": []
  }
}
```

The structure inside `data` differs by provider and platform. Consumers must treat it as platform-specific unless a future version introduces a normalized schema.

### Socket.IO acknowledgement

```javascript
socket.emit(
  "download",
  { platform: "youtube", url: "https://www.youtube.com/watch?v=example" },
  (response) => {
    console.log(response);
  }
);
```

### Socket.IO event listeners

```javascript
socket.on("download:result", (response) => console.log(response));
socket.on("download:error", (response) => console.error(response));
```

## 6. Architecture and Rewrite Model

### Current conceptual layers

The current source tree separates each responsibility as follows:

| Layer | Responsibility | Rewrite requirement |
| --- | --- | --- |
| Transport | HTTP routing, JSON serialization, CORS, request logging, Socket.IO lifecycle | Replace framework-specific code but preserve the contracts in Sections 4 and 5. |
| Controller/handler | Read the incoming URL, invoke the appropriate adapter, translate outcomes into envelopes | May be merged into routes in another language, but preserve validation and error behavior. |
| Platform adapter | Make provider-specific outbound requests and parse provider responses | Keep one isolated adapter per platform so a provider can be repaired without changing transport code. |
| Provider client/parser | HTTP requests, form encoding, headers, HTML/JSON parsing, response shaping | Make this replaceable and testable with mocked provider responses. |

### Recommended migration architecture

A rewrite should implement:

1. One `Downloader` interface/protocol, e.g. `download(url) -> result`.
2. A registry mapping the canonical platform identifiers to downloader instances.
3. A shared application service that validates the platform, invokes the registry entry, and returns the transport-independent success/error result.
4. Thin HTTP and Socket.IO adapters that invoke that shared application service.
5. Separate configuration for listening host, port, CORS policy, timeouts, provider credentials/tokens, admin credentials, and database path.
6. A token repository that creates opaque random tokens, stores SHA-256 token hashes, verifies active tokens, records last use, and revokes tokens.
7. An admin-session repository that stores expiring server-side sessions and signs session cookies with `SECRET_KEY`.
8. A server-rendered admin dashboard that calls token-management use cases without exposing token hashes or plaintext historical tokens.

Do not create separate downloader logic for HTTP and sockets. Both transports must call the same application service so they produce equivalent content for the same platform and URL.

### Adapter behavior

Adapters currently depend on multiple external downloader websites or libraries. They may use JSON APIs, HTML scraping, URL form submissions, browser-like headers, timeouts, and provider-specific response parsing. A rewrite must preserve this behavior per platform, but keep it behind the adapter interface.

Provider behavior is not stable. Treat malformed, blocked, timed-out, or unexpected provider responses as normal adapter errors. Do not expose raw stack traces, credentials, or internal request headers to clients.

## 7. Runtime and Configuration Requirements

### Listener

- Default port: `3000`.
- Port override: `PORT` environment variable.
- Default host: `127.0.0.1`.
- Host override: `HOST` environment variable.
- HTTP and Socket.IO must share one listener.
- SQLite database default: `./data/universaldownloader.db`.
- Database-path override: `DATABASE_PATH` environment variable.
- Required security configuration: `SECRET_KEY` and `INITIAL_PASSWORD`.
- Admin-session TTL override: `ADMIN_SESSION_TTL_HOURS` (default: `12`, valid range: `1-168`).
- CORS override: `CORS_ORIGIN` (default: `*`).

`SECRET_KEY` must be a high-entropy private value used to sign admin sessions. `INITIAL_PASSWORD` is the only dashboard login credential. Neither may be committed to source control; `.env.example` must document all configuration keys with non-working placeholder values.

Binding to `127.0.0.1` makes local, same-machine access the default. Deployments that require LAN or public access must explicitly set a suitable host and place the service behind appropriate network controls.

### Cross-origin behavior

Current HTTP and Socket.IO behavior permits all origins. A rewrite must preserve this by default for compatibility, while allowing deployment configuration to restrict allowed origins without source modifications.

### Deployment constraint

The repository includes a Vercel serverless configuration for the HTTP entry point. Persistent Socket.IO connections require a long-lived runtime that supports WebSocket upgrades. A rewritten deployment must either use such a runtime for sockets or intentionally document socket unavailability in serverless-only deployments; it must not silently claim Socket.IO support where persistent connections cannot work.

## 8. Non-Functional Requirements

### Compatibility

- Keep all existing paths, query parameter names, Socket.IO event names, and success envelopes.
- Require a valid API token for all `/api/*` HTTP routes and Socket.IO handshakes.
- Platform identifiers used by the socket registry must remain case-insensitive.
- Do not remove HTTP when adding or rewriting sockets.
- Do not expose plaintext API tokens after their creation response/page has ended.

### Reliability

- A failure for one request or platform must not terminate the server.
- Apply outbound provider timeouts and translate timeout failures into the normal error contract.
- Keep work request-scoped: no socket request result may be delivered to another client.

### Security and privacy

- Do not log credentials, authorization headers, raw cookies, plaintext API tokens, token hashes, or secrets.
- Store mutable provider tokens and secrets in environment variables or a secret store rather than source code.
- Store only SHA-256 API-token hashes and revoke rather than delete token records to retain operational metadata.
- Validate that `url` is a non-empty string before using it.
- Consider SSRF controls, rate limiting, request-size limits, and origin restrictions for public deployments. These are recommended hardening measures; introducing them as a breaking default requires API versioning or documented operational configuration.

### Observability

- Log server start, connections, disconnections, and failed provider calls with enough context to troubleshoot.
- Avoid logging full sensitive URLs if deployment policy considers them private.
- Expose health/readiness checks if required by the target hosting platform. The existing root endpoint can be used as a basic liveness check.

## 9. Acceptance Criteria for a Rewrite

A migration is complete only when all of the following are true:

1. The server refuses startup if `SECRET_KEY` or `INITIAL_PASSWORD` is absent, or if `ADMIN_SESSION_TTL_HOURS` is out of range.
2. `GET /` returns a successful discovery document including dashboard, HTTP-token, and Socket.IO-token usage information.
3. The admin login rejects an incorrect password and creates an HTTP-only signed session after a correct password.
4. The dashboard lists token metadata but never plaintext historical tokens or token hashes.
5. A newly created API token is returned only once; its database record contains only its SHA-256 hash and display prefix.
6. Revoking a token immediately blocks it for HTTP and Socket.IO authentication.
7. Each of the 18 HTTP paths in Section 4.1 rejects unauthenticated requests with HTTP 401 and accepts an active bearer or `X-API-Token` token.
8. Authenticated HTTP requests accept `?url=...`, delegate to the matching adapter, and return `{ "success": true, "data": ... }` on success.
9. Unknown HTTP paths return the documented 404 envelope.
10. The HTTP and Socket.IO servers use the same configured host and port.
11. A Socket.IO client without a valid `auth.token` cannot connect; one with an active token can issue `download` using a supported case-insensitive platform name.
12. A socket success reaches the acknowledgement callback, when present, and the originating socket through `download:result`.
13. Socket validation, unsupported-platform, and adapter failures reach the callback, when present, and the originating socket through `download:error`.
14. A request from one socket is never broadcast to another socket.
15. An adapter failure does not terminate the process or prevent subsequent HTTP/socket requests.
16. Provider integrations are isolated, mockable, and have no duplicate implementations between transports.
17. Deployment documentation accurately distinguishes environments that support persistent Socket.IO connections from HTTP-only serverless environments.

## 10. Suggested Test Matrix

| Area | Required test |
| --- | --- |
| Configuration | Server rejects missing `SECRET_KEY` or `INITIAL_PASSWORD`; SQLite database initializes at `DATABASE_PATH`. |
| Root endpoint | Returns 200 and includes `endpoints`, `dashboard`, `authentication`, and `socket` fields. |
| Admin login | Incorrect password returns 401; correct password creates an HTTP-only session cookie and reaches the dashboard. |
| Token lifecycle | Dashboard creates a plaintext token once, persists only a hash/prefix, updates `lastUsedAt`, and revokes a token. |
| HTTP authentication | No token, invalid bearer token, and invalid `X-API-Token` return 401; an active token is accepted. |
| HTTP success | Mock one adapter and verify authenticated `GET /api/<platform>/download?url=...` returns the exact success envelope. |
| HTTP missing URL | Verify each current compatibility behavior, or verify the documented behavior of a deliberately versioned replacement. |
| HTTP unknown route | Returns 404 with the documented envelope. |
| HTTP adapter failure | Returns an error without terminating the server. |
| Socket authentication | A missing/invalid `auth.token` rejects connection; an active token connects to the same listener as HTTP. |
| Socket success | Callback and `download:result` receive equivalent successful payloads. |
| Socket missing fields | Callback and `download:error` receive the documented missing-field error. |
| Socket unknown platform | Callback and `download:error` receive the documented unsupported-platform error. |
| Socket isolation | Two clients submit requests; each receives only its own result. |
| Transport parity | Mock the same adapter and verify HTTP and socket responses have equivalent `success` and `data` values. |

## 11. Migration Guidance

When changing programming languages:

1. Build contract tests from Sections 4, 5, and 10 before replacing implementation code.
2. Port token hashing, token revocation, SQLite persistence, signed expiring admin sessions, and the one-time plaintext token reveal before exposing protected API routes.
3. Port one platform adapter at a time behind the shared downloader interface.
4. Keep the existing service running as a reference implementation until transport-parity and authentication tests pass.
5. Preserve the endpoint paths and Socket.IO event names; publish a versioned API instead of changing them in place.
6. Verify each external provider independently because upstream provider changes are common and unrelated to the language migration.
7. Deploy the new service to a long-lived WebSocket-capable environment before enabling Socket.IO traffic.

## 12. Known Constraints

- The product returns provider-derived download metadata; it does not guarantee that a returned third-party URL remains valid indefinitely.
- The response schema inside `data` is platform-specific and can evolve when upstream providers change.
- Some current HTTP controllers handle missing URL errors inconsistently. Preserve behavior during a compatibility rewrite, then normalize it only through a documented versioned contract.
- External provider availability, anti-bot controls, and terms of service can affect individual platforms independently.
