# Inkwell: Blog + Messenger

A blogging site with a Messenger-style chat.

- Stories with a formatted editor, cover photos, tags, drafts, search, popular sorting and saving
- Newsfeed with photos, likes, comments, editing and following; find people by name
- Live chat with photos, typing, online and seen status, unread counts and unsend
- Notifications, profiles, account settings and password reset by email
- Light and dark mode, on phones and computers

- Frontend: React (Vite) + Material UI
- Backend: Node.js + Express + Socket.IO
- MongoDB: stories, newsfeed posts, likes, comments, notifications
- MySQL: user accounts, follows, saved stories, password resets
- PostgreSQL: conversations and chat messages

## Project structure

```
inkwell/
├── docker-compose.yml          # Everything, on your own computer
├── docker-compose.prod.yml     # Everything, on a live server with HTTPS
├── deploy/                     # Setup, deploy, backup and restore scripts
├── server/
│   ├── index.js                # Entry point: databases, Socket.IO, shutdown
│   ├── app.js                  # Express app and routes
│   ├── socket.js               # Socket.IO auth and rooms
│   ├── .env.example
│   ├── package.json
│   ├── config/
│   │   ├── mongo.js            # Mongoose connection
│   │   ├── mysql.js            # MySQL pool + users table
│   │   └── postgres.js         # PostgreSQL pool + chat tables
│   ├── middleware/
│   │   ├── auth.js             # JWT verification
│   │   ├── errors.js           # 404 and error responses
│   │   ├── objectId.js         # Rejects malformed post ids
│   │   └── upload.js           # Image uploads (multer), saved in server/uploads
│   ├── utils/                  # Authors, likes, validation
│   ├── test/                   # npm test (no database needed)
│   ├── models/
│   │   ├── Post.js             # Mongoose blog post schema
│   │   └── FeedPost.js         # Newsfeed post (text and/or photo)
│   └── routes/
│       ├── auth.js             # register, login, users, profile picture (MySQL)
│       ├── feed.js             # newsfeed posts, photos, likes, comments (MongoDB)
│       ├── posts.js            # blog CRUD, likes, comments (MongoDB)
│       └── messages.js         # conversations and messages (PostgreSQL)
└── client/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── nginx.conf              # Serves the built app in Docker
    └── src/
        ├── main.jsx            # Providers
        ├── theme.js            # Light and dark colors, fonts
        ├── App.jsx             # Routes
        ├── api.js              # Axios instance with JWT header
        ├── socket.js           # Socket.IO client
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── ColorModeContext.jsx
        │   └── NotifyContext.jsx # Short messages at the bottom
        ├── components/
        │   ├── Navbar.jsx
        │   ├── UserAvatar.jsx  # Profile picture or initial
        │   ├── PostComposer.jsx # "What's on your mind?" box with photo
        │   ├── FeedPostCard.jsx # One newsfeed post
        │   └── FeedList.jsx    # Paged list of newsfeed posts
        └── pages/
            ├── AuthPage.jsx    # Login and register
            ├── Blogs.jsx       # Post list, search, pagination
            ├── PostDetail.jsx  # Read, like, comment, delete
            ├── PostEditor.jsx  # Create and edit posts
            ├── Feed.jsx        # Newsfeed: everyone's posts
            ├── Profile.jsx     # Profile picture and a person's posts
            └── Messenger.jsx   # Chat list and chat window
```

## Run with Docker

1. `cp server/.env.example server/.env`, then set `JWT_SECRET` to a long random string.
2. `docker compose up -d --build`
3. Open http://localhost:5173

## Run for development

1. Start only the databases: `docker compose up -d mongo mysql postgres`
2. In `server/.env`, set `PG_PORT=5433` (docker-compose publishes PostgreSQL on 5433).
3. Server: `cd server && npm install && npm run dev`
4. Client: `cd client && npm install && npm run dev`
5. Open http://localhost:5173

Stop the `server` and `client` containers first if they are running, because they use the same ports.

Without email settings, the "forgot password" link is printed in the server log (`docker compose logs server`).
To send real email or store images in the cloud, fill in the `SMTP_` and `S3_` values in `server/.env`.

Run the server tests with `cd server && npm test`.

## Go live

You need a Linux server with Docker, and a domain whose DNS A record points to it. Open ports 80 and 443.

1. `bash deploy/setup.sh example.com` creates `.env.production` with random passwords. Keep a safe copy of this file.
2. Fill in the `SMTP_` values in `.env.production` (needed for "forgot password"), and `S3_` for cloud image storage.
3. `bash deploy/deploy.sh` builds and starts everything. HTTPS is set up automatically. Run it again after each update.
4. Back up every night with `crontab -e`:
   `0 3 * * * cd /path/to/inkwell && bash deploy/backup.sh >> backup.log 2>&1`

Backups are kept for 14 days in `backups/`. Copy them to another computer too. Images in cloud storage are not part of the backup.
Restore with `bash deploy/restore.sh backups/<date>`.

The server creates its MySQL and PostgreSQL tables on startup. The MySQL database `blog_app` and the PostgreSQL database `messenger` are created by docker-compose. Without Docker, create them yourself first.

## API overview

| Method | Path | Description |
| --- | --- | --- |
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Log in, returns JWT |
| POST | /api/auth/forgot | Email a password reset link |
| POST | /api/auth/reset | Set a new password with the link's token |
| POST | /api/auth/password | Change password (auth) |
| GET | /api/auth/me | My profile (auth) |
| PATCH | /api/auth/me | Change username and bio (auth) |
| POST | /api/auth/avatar | Upload profile picture, field `avatar` (auth) |
| GET | /api/auth/users | List other users (auth) |
| GET | /api/auth/users/:id | Public profile |
| GET | /api/auth/users/:id/followers, /following | Follow lists |
| GET | /api/auth/people?search= | Find people (auth) |
| PUT, DELETE | /api/follows/:id | Follow or unfollow a user (auth) |
| GET | /api/notifications | Latest notifications (auth) |
| POST | /api/notifications/read | Mark them as read (auth) |
| GET | /api/feed?author=&following=&page= | Newsfeed |
| GET | /api/feed/:id | Get one feed post |
| POST | /api/feed | Create feed post, fields `text` and `image` (auth) |
| PATCH | /api/feed/:id | Edit own feed post text (auth) |
| DELETE | /api/feed/:id | Delete own feed post (auth) |
| POST | /api/feed/:id/like | Toggle like (auth) |
| POST | /api/feed/:id/comments | Add comment (auth) |
| DELETE | /api/feed/:id/comments/:commentId | Delete comment (auth) |
| GET | /api/posts?search=&tag=&author=&sort=popular&page= | List posts |
| GET | /api/posts/:id | Get one post |
| GET | /api/posts/saved | Stories I saved (auth) |
| PUT, DELETE | /api/posts/:id/save | Save or unsave a story (auth) |
| GET | /api/posts/drafts | My drafts (auth) |
| POST | /api/posts | Create post or draft, optional `cover` image (auth) |
| PUT | /api/posts/:id | Edit own post (auth) |
| DELETE | /api/posts/:id | Delete own post (auth) |
| POST | /api/posts/:id/like | Toggle like (auth) |
| POST | /api/posts/:id/comments | Add comment (auth) |
| DELETE | /api/posts/:id/comments/:commentId | Delete comment (auth) |
| GET | /api/messages/conversations | My conversations (auth) |
| POST | /api/messages/conversations | Open or create chat with userId (auth) |
| GET | /api/messages/conversations/:id/messages?before= | 50 messages, latest or before an id (auth) |
| DELETE | /api/messages/conversations/:id/messages/:messageId | Unsend own message (auth) |
| POST | /api/messages/conversations/:id/messages | Send text and/or an `image` (auth) |
| POST | /api/messages/conversations/:id/read | Mark chat as seen (auth) |
| GET | /api/messages/unread | Unread message count (auth) |
| GET | /api/health | Server is up |

Socket.IO: the client connects with `auth: { token }`. The server emits `message:new`, `message:read`, `message:deleted`, `typing`, `presence`, `presence:list` and `notification:new`. The client emits `typing` with a conversation id.
