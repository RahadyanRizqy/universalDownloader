# Universal Downloader

A Node.js service that resolves download metadata and links for media hosted on popular platforms. This fork adds a lightweight, password-protected admin dashboard, SQLite-backed API-token management, and authenticated Socket.IO access while retaining the original downloader integrations.

## Source and Attribution

This repository is a fork of [milancodess/universalDownloader](https://github.com/milancodess/universalDownloader), created by [Milan Bhandari](https://github.com/milancodess).

- Original repository: https://github.com/milancodess/universalDownloader
- This fork: https://github.com/RahadyanRizqy/universalDownloader

Please consult the upstream repository for original credits, licensing, and upstream changes. Fork-specific dashboard, token, SQLite, and Socket.IO authentication changes are maintained here.

## Features

- Media download metadata for Bluesky, CapCut, Dailymotion, Douyin, Facebook, Instagram, Kuaishou, LinkedIn, Pinterest, Reddit, Snapchat, SoundCloud, Spotify, Terabox, Threads, TikTok, Tumblr, Twitter/X, and YouTube.
- Authenticated REST API with bearer-token or `X-API-Token` support.
- Socket.IO download requests authenticated during the connection handshake.
- Password-only admin dashboard for creating and revoking API tokens.
- SQLite persistence for token metadata and expiring admin sessions.
- Plaintext tokens are shown once; only their SHA-256 hashes are stored.

## Requirements

- Node.js 18 or newer.
- npm.

## Installation

```bash
git clone https://github.com/RahadyanRizqy/universalDownloader.git
cd universalDownloader
npm install
```

## Configuration

Create your local environment file from the template:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set at least these values before starting the service:

```dotenv
SECRET_KEY=generate-a-long-random-secret
INITIAL_PASSWORD=set-a-strong-admin-password
```

Generate a suitable `SECRET_KEY` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `HOST` | No | `127.0.0.1` | Listener host. |
| `PORT` | No | `3000` | Listener port. |
| `NODE_ENV` | No | `development` | Set to `production` to use secure admin cookies. |
| `SECRET_KEY` | Yes | None | High-entropy private key used to sign admin sessions. |
| `INITIAL_PASSWORD` | Yes | None | Password for the admin dashboard login. |
| `DATABASE_PATH` | No | `./data/universaldownloader.db` | SQLite database location. |
| `ADMIN_SESSION_TTL_HOURS` | No | `1` in `.env.example`; `12` when unset | Admin session lifetime; must be from 1 to 168 hours. |
| `CORS_ORIGIN` | No | `*` | Allowed HTTP and Socket.IO origin. Restrict this in public deployments. |

Never commit `.env` or the generated `data/` directory. Both are excluded by `.gitignore`.

## Start and Admin Setup

Start the server:

```bash
npm start
```

Open [http://localhost:3000/admin](http://localhost:3000/admin), sign in with `INITIAL_PASSWORD`, then create an API token. The dashboard shows a newly generated token exactly once, so copy it before leaving the page.

The root discovery endpoint is available at [http://localhost:3000/](http://localhost:3000/).

## HTTP API

All downloader endpoints require an active API token. Send either header:

```http
Authorization: Bearer <api-token>
```

```http
X-API-Token: <api-token>
```

Example:

```bash
curl -H "Authorization: Bearer <api-token>" "http://localhost:3000/api/meta/download?url=https://www.instagram.com/p/example/"
```

Successful requests return a platform-specific `data` payload:

```json
{
  "success": true,
  "data": {
    "media": "platform-specific download information"
  }
}
```

Invalid, missing, or revoked tokens return HTTP 401:

```json
{
  "success": false,
  "error": "A valid API token is required."
}
```

### Endpoints

| Endpoint | Description | Method |
| --- | --- | --- |
| `/api/bluesky/download` | Download Bluesky media | GET |
| `/api/capcut/download` | Download CapCut media | GET |
| `/api/dailymotion/download` | Download Dailymotion media | GET |
| `/api/douyin/download` | Download Douyin media | GET |
| `/api/kuaishou/download` | Download Kuaishou media | GET |
| `/api/linkedin/download` | Download LinkedIn media | GET |
| `/api/meta/download` | Download Facebook or Instagram media | GET |
| `/api/pinterest/download` | Download Pinterest media | GET |
| `/api/reddit/download` | Download Reddit media | GET |
| `/api/snapchat/download` | Download Snapchat media | GET |
| `/api/soundcloud/download` | Download SoundCloud media | GET |
| `/api/spotify/download` | Download Spotify media | GET |
| `/api/terabox/download` | Download Terabox media | GET |
| `/api/threads/download` | Download Threads media | GET |
| `/api/tiktok/download` | Download TikTok media | GET |
| `/api/tumblr/download` | Download Tumblr media | GET |
| `/api/twitter/download` | Download Twitter/X media | GET |
| `/api/youtube/download` | Download YouTube media | GET |

Every endpoint accepts the media URL in the `url` query parameter.

## Socket.IO API

Authenticate when connecting:

```javascript
const { io } = require("socket.io-client");

const socket = io("http://localhost:3000", {
  auth: { token: "<api-token>" },
});
```

Submit a request and optionally receive an acknowledgement callback:

```javascript
socket.emit(
  "download",
  {
    platform: "youtube",
    url: "https://www.youtube.com/watch?v=example",
  },
  (response) => console.log(response)
);
```

The server also sends one of these events to the requesting socket:

- `download:result` - `{ success: true, data: ... }`
- `download:error` - `{ success: false, error: "..." }`

Supported Socket.IO platform values are the lower-case identifiers from the endpoint table, for example `youtube`, `tiktok`, `meta`, and `soundcloud`.

## Project Structure

```text
.
|-- controllers/     HTTP request handlers
|-- routes/          Express route definitions
|-- services/        Platform-specific downloader integrations
|-- lib/             SQLite token store and admin-session support
|-- views/           Lightweight server-rendered admin dashboard
|-- .env.example     Configuration template
|-- PRD.md           Product and migration requirements
`-- index.js         HTTP and Socket.IO application entry point
```

## Documentation

- [PRD.md](./PRD.md) defines the product contract, authentication, Socket.IO behavior, SQLite persistence, and language-migration requirements.
- [.env.example](./.env.example) lists all environment variables.

## Contributing

Contributions are welcome. Keep downloader integrations isolated per platform, preserve the API and Socket.IO contracts, and do not commit secrets, generated SQLite files, or plaintext tokens.
