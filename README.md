SafariFlix 1.0/
│
├── public/              ← At root level, NOT inside models
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   ├── index.html
│   ├── login.html
│   ├── movie.html
│   ├── profile.html
│   ├── register.html
│   ├── search.html
│   └── upload.html
│
├── models/
│   ├── User.js
│   ├── Movie.js
│   ├── Review.js
│   ├── Comment.js
│   └── Activity.js
│
├── routes/
│   ├── auth.js
│   ├── movies.js
│   ├── reviews.js
│   ├── comments.js
│   └── users.js
│
├── middleware/
│   └── auth.js
│
├── uploads/
│   ├── posters/
│   └── videos/
│
├── .env
├── package.json
├── server.js
└── README.md