# ☘️ Kiwi Pro

A professional, modular Discord.js v14 moderation, security and welcome bot. Slash commands only, JSON storage by default (swappable to MongoDB), and built to run cleanly on Railway.

## Features

- 🛡️ **Moderation** — warn, timeout, kick, ban (with optional duration), purge, lock/unlock, slowmode, full moderation logs
- 🤖 **Smart Auto-Moderation** — bad word filter, anti-spam, anti-link, anti-invite, anti-mention-spam, anti-caps, anti-emoji-spam, repeated-message detection, scam/phishing link filter
- 👋 **Welcome System** — auto role, welcome embed, avatar-based welcome card, and a rules embed generated entirely from `config/rules.json`
- 🔒 **Security** — anti-raid join-rate detection, minimum account age checks, suspicious-join alerts
- 📜 **Moderation History** — `/history`, `/clearhistory`, per-user case log
- 📝 **Moderator Notes** — `/note add|view|remove`
- ⏰ **Temporary Punishments** — temporary bans are automatically lifted when they expire
- 📋 **Audit Logs** — message edits/deletes, joins/leaves, role & nickname changes, voice channel activity
- 👑 **Admin & Info Tools** — `/help`, `/setup`, `/settings`, `/serverinfo`, `/userinfo`, `/avatar`, `/roleinfo`, `/channelinfo`, `/botinfo`
- ⚙️ **Interactive `/setup` wizard** — configure everything with select menus and modals, no code edits required

## Why the rules and settings are in JSON, not code

`config/rules.json` holds the welcome message text and the entire rules list (headings, emojis, lines) that gets posted in the welcome channel. `config/config.json` holds bot branding (colors/name) and the **default** settings every server starts with. You can edit either file any time — no JavaScript knowledge required — and restart the bot to apply changes. Per-server settings configured through `/setup` are stored separately in `data/guilds/<guildId>.json` and are not affected by edits to `config/config.json`'s defaults (those only apply to brand-new servers).

To edit the rules shown to new members, open `config/rules.json` and change the `sections` array — each entry is `{ "heading": "...", "lines": ["..."] }`. No code changes needed.

## Project Structure

```
kiwi-pro/
├── index.js                  # Bot entry point
├── config/
│   ├── config.json           # Branding + default per-guild settings
│   └── rules.json            # Welcome text + server rules (edit this to change rules)
├── commands/
│   ├── admin/                # help, setup, settings, serverinfo, userinfo, avatar, roleinfo, channelinfo, botinfo
│   └── moderation/           # warn, timeout, kick, ban, purge, lock, unlock, slowmode, history, clearhistory, note
├── events/                   # ready, interactionCreate, guildMemberAdd/Remove, message*, guildMemberUpdate, voiceStateUpdate
├── handlers/                 # commandHandler.js, eventHandler.js
├── utils/                    # database.js, embeds.js, permissions.js, logger.js, autoMod.js, moderationLog.js, rulesEmbed.js
├── data/                     # JSON storage (auto-created at runtime, git-ignored)
└── logs/                     # Daily log files (auto-created, git-ignored)
```

## Setup

### 1. Create your bot application

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) and create a new application.
2. Under **Bot**, click **Add Bot**, then copy the **Token** (this is your `DISCORD_TOKEN`).
3. Under **Bot → Privileged Gateway Intents**, enable:
   - Server Members Intent
   - Message Content Intent
4. Under **General Information**, copy the **Application ID** (this is your `CLIENT_ID`).
5. Under **OAuth2 → URL Generator**, select the `bot` and `applications.commands` scopes, and permissions: Administrator (simplest) or at minimum: Manage Roles, Manage Channels, Kick Members, Ban Members, Moderate Members, Manage Messages, Read Message History, Send Messages, Embed Links, Attach Files. Use the generated URL to invite the bot to your server.

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in the values:

```
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_application_client_id_here
DEV_GUILD_ID=            # optional, for instant command sync during development
DB_DRIVER=json           # or "mongodb"
MONGODB_URI=             # only needed if DB_DRIVER=mongodb
OWNER_IDS=                # optional, comma separated
```

### 3. Install dependencies and run

```bash
npm install
npm start
```

Slash commands register automatically on startup — instantly if `DEV_GUILD_ID` is set, or within ~1 hour globally otherwise.

### 4. Run `/setup` in your server

As an administrator, run `/setup` and use the menu to configure your welcome channel, log channel, auto role, moderator roles, auto-moderation, and more.

## Deploying to Railway

1. Push this project to a GitHub repository.
2. In [Railway](https://railway.app), create a new project → **Deploy from GitHub repo**.
3. Add the environment variables from `.env.example` in Railway's **Variables** tab.
4. Railway will detect `railway.json` / Nixpacks automatically and run `node index.js`. No further configuration is required.
5. Once deployed, invite the bot and run `/setup`.

## Switching from JSON to MongoDB

All storage goes through `utils/database.js`. To switch:

1. `npm install mongodb`
2. Set `DB_DRIVER=mongodb` and `MONGODB_URI=...` in your `.env`.
3. In `utils/database.js`, fill in the commented-out `mongoDriver` implementation (a skeleton with `getGuildSettings`/`setGuildSettings` is already provided) and change the final `module.exports` line to select it when `DRIVER === 'mongodb'`.

No other file in the project talks to storage directly, so nothing else needs to change.

## Notes

- Discord.js v14, CommonJS, Node.js 20+.
- No deprecated API usage; slash commands only.
- Designed to scale to large servers by avoiding full-guild member fetches in hot paths.
- Timeouts expire natively via Discord; temporary bans are tracked and auto-lifted by a background scheduler in `index.js`.
