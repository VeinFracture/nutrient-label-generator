# Label Studio

Label Studio is an internal workspace for creating and exporting active ingredient labels. Every authorized account can open and edit every project.

## Setup

1. Install Bun 1.4.4 and provision a PostgreSQL database for the app. Copy [`.env.example`](.env.example) to `.env.local`.
2. Register a confidential OIDC client in y4account. Enable the authorization code flow with PKCE and the `openid`, `profile`, and `email` scopes. Use `client_secret_basic` for token authentication. Register `<BETTER_AUTH_URL>/api/auth/callback/y4` as the exact redirect URI.
3. Configure the environment variables below and run the migrations.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL. Use TLS for a remote database. |
| `BETTER_AUTH_URL` | The app origin, such as `http://localhost:3000` for local development. Use the public HTTPS origin in production. |
| `BETTER_AUTH_SECRET` | A persistent random secret. Generate one with `openssl rand -base64 32`. |
| `Y4_OIDC_CLIENT_ID` | The registered y4account client ID. |
| `Y4_OIDC_CLIENT_SECRET` | The registered y4account client secret. |
| `ALLOWED_EMAILS` | A comma-separated list of exact email addresses. Matching is case-insensitive, and accounts must have verified email addresses. An empty list denies access. |

```sh
bun install --frozen-lockfile
bun run db:migrate
bun run dev
```

For production outside Docker, provide the same environment variables at runtime, run `bun run db:migrate` against the deployment database, then run `bun run build` and `bun run start`. Keep PostgreSQL on durable storage and include it in backups. Apply changes to the email allowlist by updating the environment and restarting the app.

## Deploy on Dokploy

1. Create a Dokploy Application from this repository. Select **Dockerfile** as the build type, set **Dockerfile Path** to `Dockerfile` and **Docker Context Path** to `.`, and leave **Docker Build Stage** blank to use the final stage.
2. Configure the variables from [Setup](#setup) in the application's **Environment** tab. If PostgreSQL runs on Dokploy, attach the app to the database's private Docker network and use the database's internal hostname and port in `DATABASE_URL`. The database can stay behind the firewall. The database role must be able to apply migrations. Set `BETTER_AUTH_URL` to the public HTTPS origin and register the corresponding y4account redirect URI.
3. Add the public domain with HTTPS enabled, set its **Container Port** to `3000`, and deploy. The container applies pending migrations at startup using its runtime `DATABASE_URL`, then starts serving requests. A migration failure stops the container before the server starts.

The `migrate` Docker target is available for running migrations separately. On the Dokploy host, use the database's Docker network and an environment file that supplies `DATABASE_URL`.

```sh
docker build --target migrate -t label-studio-migrate .
docker run --rm --network dokploy-network --env-file /path/to/production.env label-studio-migrate
```

## Editing labels

Create a project from **All projects** or open an existing one. Add ingredients directly or group them under named categories. Enter each amount per serving, then set the serving count, colors, and optional background image. The editor uses the sum of the **mg** entries for the active ingredient mass per serving and multiplies that sum by the serving count for the container total. Other units appear on the label as entered.

**Save changes** makes the label available to the workspace. The editor keeps your draft if someone else saves a newer version while you are working. **Export PNG** downloads the current proof, including unsaved edits. Standard exports are 1,440 pixels wide and grow vertically with the label. Very tall labels scale down to stay within browser canvas limits.

## Connect ChatGPT

1. Deploy Label Studio at a public HTTPS origin and apply the database migrations. Use that origin for `BETTER_AUTH_URL`.
2. In Label Studio, open **MCP setup** and copy the server URL. In [ChatGPT Plugins](https://chatgpt.com/plugins), choose **Add custom MCP server** and paste the URL.
3. Choose **OAuth** with **Client ID Metadata Document (CIMD)** and create the plugin. When prompted to connect, sign in with your allowlisted y4account and approve access.

Your ChatGPT account can use a different email address. Label Studio uses your y4account to check workspace access and attribute edits. The connection permits reading, creating, and editing labels across the shared workspace. The **Access token** controls on the MCP setup page are for clients using a manually generated bearer token, such as Codex CLI.

Ask the connected assistant to show a saved label as an image. The `export_label_png` tool takes the project `id` and returns the PNG as MCP image content.
