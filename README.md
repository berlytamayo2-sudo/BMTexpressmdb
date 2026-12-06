# BMT Student & Teacher Management API — Elective 3 (Module 8)

## Description

A structured backend and web application developed using **Node.js**, **Express.js**, **MongoDB**, and **Mongoose** for **Elective 3 — Module 8: Backend Application Development**. The project follows a modular architecture (separation of concerns across `config`, `controllers`, `middleware`, `models`, and `routes`) and provides dual-role authentication (**Student** & **Teacher** registration and login) plus complete CRUD operations for both **Students** and **Teachers** through a RESTful API and a modern web interface.

## Live Deployment

- **Live App (Render):** https://bmtexpressmdb.onrender.com
- **Students API:** https://bmtexpressmdb.onrender.com/api/students
- **Teachers API:** https://bmtexpressmdb.onrender.com/api/teachers
- **Auth API:** https://bmtexpressmdb.onrender.com/api/auth
- **GitHub Repository:** https://github.com/berlytamayo2-sudo/BMTexpressmdb

## Features

- **Dual-Role Registration & Login**
  - Register as a **Student** (with Course & Year Level) or **Teacher** (with Department & Subject)
  - Secure password hashing (`crypto.scrypt`) and signed session tokens
  - Protected session verification (`GET /api/auth/me`) and Sign Out
- **Student CRUD** (`POST`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`)
- **Teacher CRUD** (`POST`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`)
- **Centralized Error Handling** (`CastError`, `ValidationError`, duplicate key `11000`, invalid JSON, and `404` invalid endpoints)
- **Modern Web Dashboard** with live KPI counters, Student/Teacher directory tabs, instant search, and Edit/Delete actions

## Technologies Used

- **Node.js**
- **Express.js** (v5)
- **MongoDB** (Local & MongoDB Atlas)
- **Mongoose**
- **dotenv**
- **Postman** (API testing)
- **Render** (Cloud hosting)

## Project Structure

```text
BMTexpress/
├── config/
│   └── database.js           # MongoDB connection setup
├── controllers/
│   ├── authController.js     # Register, login, and session profile logic
│   ├── studentController.js  # CRUD business logic for students
│   └── teacherController.js  # CRUD business logic for teachers
├── middleware/
│   ├── authMiddleware.js     # Password hashing, JWT signing, and Bearer auth guard
│   └── errorHandler.js       # Centralized error-handling middleware
├── models/
│   ├── Student.js            # Mongoose Student schema and model
│   ├── Teacher.js            # Mongoose Teacher schema and model
│   └── User.js               # Mongoose User schema (student / teacher accounts)
├── routes/
│   ├── authRoutes.js         # Express Router for /api/auth
│   ├── studentRoutes.js      # Express Router for /api/students
│   └── teacherRoutes.js      # Express Router for /api/teachers
├── public/                   # Frontend HTML, CSS, and client-side JS
├── tests/
│   └── students.test.js      # Automated Auth, Student CRUD & Teacher CRUD tests
├── .env                      # Environment variables (ignored by Git)
├── .gitignore                # Ignored files (node_modules, .env, archive)
├── app.js                    # Main Express application entry point
├── package.json              # Project metadata, dependencies, and scripts
└── README.md                 # Project documentation
```

## Installation & Configuration

1. Clone or download the repository:
   ```powershell
   git clone https://github.com/berlytamayo2-sudo/BMTexpressmdb.git
   cd BMTexpressmdb
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
   *(On Windows PowerShell with script execution restrictions, use `npm.cmd install`.)*
3. Create a `.env` file in the root directory:
   ```env
   PORT=3000
   MONGO_URI=mongodb://127.0.0.1:27017/BMT_studentdb
   ```
   *(For MongoDB Atlas or Render, set `MONGO_URI` to your Atlas `mongodb+srv://...` connection string.)*

## Running the Application

Ensure MongoDB is running, then start the server:

```powershell
npm start
```

Or run in development mode with Nodemon (if installed):

```powershell
npm run dev
```

When running successfully, the terminal displays:

```text
MongoDB Connected Successfully
Server running on port 3000
```

- **Local Web Portal:** `http://localhost:3000/`
- **Students API:** `http://localhost:3000/api/students`
- **Teachers API:** `http://localhost:3000/api/teachers`
- **Auth API:** `http://localhost:3000/api/auth`

## API Documentation

### Authentication Endpoints (`/api/auth`)

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Register a Student or Teacher account | `201 Created` |
| `POST` | `/api/auth/login` | Sign in with email and password | `200 OK` |
| `GET` | `/api/auth/me` | Get current logged-in user (requires `Bearer <token>`) | `200 OK` |

### Student Endpoints (`/api/students`)

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/students` | Retrieve all students (`count` and `data`) | `200 OK` |
| `GET` | `/api/students/:id` | Retrieve one student by MongoDB `_id` | `200 OK` |
| `POST` | `/api/students` | Create a new student | `201 Created` |
| `PUT` | `/api/students/:id` | Update an existing student by `_id` | `200 OK` |
| `DELETE` | `/api/students/:id` | Delete a student by `_id` | `200 OK` |

### Teacher Endpoints (`/api/teachers`)

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/teachers` | Retrieve all teachers (`count` and `data`) | `200 OK` |
| `GET` | `/api/teachers/:id` | Retrieve one teacher by MongoDB `_id` | `200 OK` |
| `POST` | `/api/teachers` | Create a new teacher | `201 Created` |
| `PUT` | `/api/teachers/:id` | Update an existing teacher by `_id` | `200 OK` |
| `DELETE` | `/api/teachers/:id` | Delete a teacher by `_id` | `200 OK` |

### Error Status Codes

- `400 Bad Request` — Invalid ID (`CastError`), missing/invalid fields (`ValidationError`), or malformed JSON
- `401 Unauthorized` — Invalid login credentials or missing/expired Bearer token
- `404 Not Found` — Record or API endpoint does not exist
- `409 Conflict` — Duplicate email (`Duplicate value is not allowed` / account already exists)
- `500 Internal Server Error` — Unexpected server error

## Database Documentation

- **Database:** `BMT_studentdb` (configurable via `MONGO_URI` in `.env`)
- **Collections:** `students`, `teachers`, `users`

### `students` Collection
| Field | Data Type | Validation / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated unique identifier |
| `name` | `String` | Required, trimmed |
| `email` | `String` | Required, unique index, lowercase, trimmed |
| `course` | `String` | Required, trimmed |
| `yearLevel` | `Number` | Required, `1` to `5` |
| `createdAt` / `updatedAt` | `Date` | Auto-managed via `timestamps: true` |

### `teachers` Collection
| Field | Data Type | Validation / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated unique identifier |
| `name` | `String` | Required, trimmed |
| `email` | `String` | Required, unique index, lowercase, trimmed |
| `department` | `String` | Required, trimmed |
| `subject` | `String` | Required, trimmed |
| `createdAt` / `updatedAt` | `Date` | Auto-managed via `timestamps: true` |

### `users` Collection
| Field | Data Type | Validation / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated unique identifier |
| `name` | `String` | Required, trimmed |
| `email` | `String` | Required, unique index, lowercase, trimmed |
| `passwordHash` | `String` | Salted `scrypt` hash (`select: false`) |
| `role` | `String` | Required, `"student"` or `"teacher"` |
| `createdAt` / `updatedAt` | `Date` | Auto-managed via `timestamps: true` |

## Testing Documentation

Run the automated integration test suite:

```powershell
npm test
```

## Author

Beverly Tamayo (BMT)
