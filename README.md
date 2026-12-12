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
│   ├── index.js                # Express + Socket.IO entry point
│   ├── socket.js               # Socket.IO auth and rooms
│   ├── .env.example
│   ├── package.json
│   ├── config/
│   │   ├── mongo.js            # Mongoose connection
│   │   ├── mysql.js            # MySQL pool + users table
│   │   └── postgres.js         # PostgreSQL pool + chat tables
│   ├── middleware/
│   │   ├── auth.js             # JWT verification
│   │   └── upload.js           # Image uploads (multer), saved in server/uploads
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
    └── src/
        ├── main.jsx            # Theme + providers
        ├── App.jsx             # Routes
        ├── api.js              # Axios instance with JWT header
        ├── socket.js           # Socket.IO client
        ├── context/
        │   └── AuthContext.jsx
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

## Setup

1. Start the databases: `docker compose up -d` (or install MongoDB, MySQL and PostgreSQL yourself).
2. Server: `cd server && cp .env.example .env && npm install && npm run dev`
3. Client: `cd client && npm install && npm run dev`
4. Open http://localhost:5173

The server creates its MySQL and PostgreSQL tables on startup. The MySQL database `blog_app` and the PostgreSQL database `messenger` are created by docker-compose. Without Docker, create them yourself first.

## API overview

| Method | Path | Description |
| --- | --- | --- |
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Log in, returns JWT |
| GET | /api/auth/users | List other users (auth) |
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

Socket.IO: the client connects with `auth: { token }`. The server emits `message:new` to both participants.
