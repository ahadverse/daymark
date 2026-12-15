# Daymark task board

A single-page team task board built with Next.js App Router, JavaScript, Tailwind CSS, and MongoDB through Mongoose.
The board uses a dark-only interface.

## Requirements

- Node.js 20.9 or newer
- npm
- MongoDB running locally, or a MongoDB Atlas connection string

## Set up and run

The project files in this directory are ready to run. To scaffold an equivalent blank
Next.js project first, use `npx create-next-app@latest team-task-board`, choosing
JavaScript, Tailwind CSS, and App Router when prompted, then copy these project files
into it. Mongoose is included in this project's dependencies; for a fresh scaffold,
install it with `npm install mongoose`.

From this directory, install dependencies and configure the database:

```powershell
npm install
Copy-Item .env.example .env.local
```

Edit `.env.local` and set `MONGODB_URI` to your MongoDB connection string. For example:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/team-task-board
```

## Telegram assignment notifications

The app can send a message to a Telegram group when a task is created and when
its assignee changes.

1. Create a Telegram bot with [@BotFather](https://t.me/BotFather) and copy its token.
2. Add the bot to your team group. Send a message in that group so Telegram can
   identify the chat.
3. Find the group chat ID using the bot's `getUpdates` endpoint, then add both
   values to `.env.local`:

```dotenv
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_group_chat_id
```

Keep the bot token private and never use a `NEXT_PUBLIC_` prefix. Restart the
Next.js server after changing environment variables. If Telegram is unavailable
or not configured, the task is still saved and the board reports that the
notification could not be delivered.

## Discord notifications

The app can also send task creation, reassignment, and new comment notifications
to a Discord channel.

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications),
   add a bot, and copy its token.
2. Invite the bot to your server with permission to view the target channel and
   send messages.
3. Enable Developer Mode in Discord, right-click the target channel, and choose
   **Copy Channel ID**.
4. Add the bot token and channel ID to `.env.local`:

```dotenv
DISCORD_BOT_TOKEN=your_bot_token
DISCORD_CHANNEL_ID=your_channel_id
```

Keep the bot token private and never use a `NEXT_PUBLIC_` prefix. Restart the
Next.js server after changing environment variables. Discord notifications are
independent of Telegram; if Discord is unavailable or not configured, tasks and
comments are still saved.

For MongoDB Atlas SRV connections, you can optionally set
`DNS_SERVERS=1.1.1.1,1.0.0.1`. The app applies these resolvers before connecting
to MongoDB.

Then run:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To create a production build and run it locally:

```powershell
npm run build
npm start
```

## Project structure

- `app/page.js` and `components/` contain the client-side board and its UI.
- `app/api/tasks/` provides the task collection and individual-task API handlers.
- `lib/constants.js` is the shared source for team members, statuses, priorities, and tags.
- `lib/mongodb.js` caches the Mongoose connection across hot reloads.
- `models/Task.js` defines and validates the MongoDB task schema.
