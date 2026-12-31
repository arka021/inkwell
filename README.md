# Inkwell: Blog + Messenger

A blogging site with a Messenger-style chat.

- Frontend: React (Vite) + Material UI
- Backend: Node.js + Express + Socket.IO
- MongoDB: blog posts and newsfeed posts, likes, comments
- MySQL: user accounts and profile pictures
- PostgreSQL: conversations and chat messages

## Project structure

```
inkwell/
├── docker-compose.yml          # MongoDB, MySQL, PostgreSQL for local dev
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

Run the server tests with `cd server && npm test`.

The server creates its MySQL and PostgreSQL tables on startup. The MySQL database `blog_app` and the PostgreSQL database `messenger` are created by docker-compose. Without Docker, create them yourself first.

## API overview

| Method | Path | Description |
| --- | --- | --- |
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Log in, returns JWT |
| GET | /api/auth/me | My profile (auth) |
| POST | /api/auth/avatar | Upload profile picture, field `avatar` (auth) |
| GET | /api/auth/users | List other users (auth) |
| GET | /api/auth/users/:id | Public profile |
| GET | /api/feed?author=&page= | Newsfeed |
| POST | /api/feed | Create feed post, fields `text` and `image` (auth) |
| DELETE | /api/feed/:id | Delete own feed post (auth) |
| POST | /api/feed/:id/like | Toggle like (auth) |
| POST | /api/feed/:id/comments | Add comment (auth) |
| GET | /api/posts?search=&tag=&page= | List posts |
| GET | /api/posts/:id | Get one post |
| POST | /api/posts | Create post (auth) |
| PUT | /api/posts/:id | Edit own post (auth) |
| DELETE | /api/posts/:id | Delete own post (auth) |
| POST | /api/posts/:id/like | Toggle like (auth) |
| POST | /api/posts/:id/comments | Add comment (auth) |
| GET | /api/messages/conversations | My conversations (auth) |
| POST | /api/messages/conversations | Open or create chat with userId (auth) |
| GET | /api/messages/conversations/:id/messages | Message history (auth) |
| POST | /api/messages/conversations/:id/messages | Send message (auth) |
| GET | /api/health | Server is up |

Socket.IO: the client connects with `auth: { token }`. The server emits `message:new` to both participants.
