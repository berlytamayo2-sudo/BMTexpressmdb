# BMT Student Management API — Elective 3 (Module 8)

## Description

A structured backend and web application developed using **Node.js**, **Express.js**, **MongoDB**, and **Mongoose** for **Elective 3 — Module 8: Backend Application Development**. The project follows a modular architecture (separation of concerns across `config`, `controllers`, `middleware`, `models`, and `routes`) and provides full CRUD operations for managing student records through both a RESTful API and an HTML/CSS/JavaScript interface.

## Live Deployment

- **Live App (Render):** https://bmtexpressmdb.onrender.com
- **API Base URL:** https://bmtexpressmdb.onrender.com/api/students
- **GitHub Repository:** https://github.com/berlytamayo2-sudo/BMTexpressmdb

## Features

- Add Student (`POST /api/students`)
- View All Students (`GET /api/students`)
- View Student by ID (`GET /api/students/:id`)
- Update Student (`PUT /api/students/:id`)
- Delete Student (`DELETE /api/students/:id`)
- Centralized error-handling middleware (`CastError`, `ValidationError`, duplicate email `11000`, invalid JSON, and `404` invalid endpoints)
- Responsive web interface in `public/` with client-side search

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
│   └── studentController.js  # CRUD business logic for students
├── middleware/
│   └── errorHandler.js       # Centralized error-handling middleware
├── models/
│   └── Student.js            # Mongoose Student schema and model
├── routes/
│   └── studentRoutes.js      # Express Router defining student endpoints
├── public/                   # Frontend HTML, CSS, and client-side JS
├── tests/
│   └── students.test.js      # Automated API and MongoDB integration tests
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

- **Local Web Interface:** `http://localhost:3000/`
- **Local API Endpoint:** `http://localhost:3000/api/students`

## API Documentation

Base URL: `/api/students`

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/` | API status message (JSON) or Web UI (Browser) | `200 OK` |
| `GET` | `/api/students` | Retrieve all students (`count` and `data`) | `200 OK` |
| `GET` | `/api/students/:id` | Retrieve one student by MongoDB `_id` | `200 OK` |
| `POST` | `/api/students` | Create a new student | `201 Created` |
| `PUT` | `/api/students/:id` | Update an existing student by `_id` | `200 OK` |
| `DELETE` | `/api/students/:id` | Delete a student by `_id` | `200 OK` |

### Error Status Codes

- `400 Bad Request` — Invalid student ID (`CastError`), missing/invalid fields (`ValidationError`), or malformed JSON
- `404 Not Found` — Student record (`Student not found`) or API endpoint (`API endpoint not found`) does not exist
- `409 Conflict` — Duplicate email (`Duplicate value is not allowed`)
- `500 Internal Server Error` — Unexpected server error

### Example JSON Request Body (`POST` / `PUT`)

```json
{
  "name": "Juan Dela Cruz",
  "email": "juan@gmail.com",
  "course": "BSIT",
  "yearLevel": 3
}
```

## Database Documentation

- **Database:** `BMT_studentdb` (configurable via `MONGO_URI` in `.env`)
- **Collection:** `students`

| Field | Data Type | Validation / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Automatically generated unique identifier |
| `name` | `String` | Required, trimmed |
| `email` | `String` | Required, unique index, lowercase, trimmed |
| `course` | `String` | Required, trimmed |
| `yearLevel` | `Number` | Required, `1` to `5` |
| `createdAt` | `Date` | Automatically added by Mongoose `timestamps` |
| `updatedAt` | `Date` | Automatically updated by Mongoose `timestamps` |

## Testing Documentation

Run the automated integration test suite:

```powershell
npm test
```

| Test ID | Feature | Expected Result |
| --- | --- | --- |
| `TC-01` | Create Student | Returns `201` and saves the student document in MongoDB |
| `TC-02` | View Students | Returns `200` with `count` and all registered students |
| `TC-03` | View Student by ID | Returns `200` with the matching student's information |
| `TC-04` | Update Student | Returns `200` with the updated student details |
| `TC-05` | Delete Student | Returns `200` and removes the student record from MongoDB |
| `TC-06` | Invalid Student ID | Returns `400` (`Invalid resource ID`) or `404` (`Student not found`) |
| `TC-07` | Missing / Invalid Field | Returns `400` (`Validation failed`) |
| `TC-08` | Duplicate Email | Returns `409` (`Duplicate value is not allowed`) |
| `TC-09` | Invalid API Route | Returns `404` (`API endpoint not found`) |

## Author

Beverly Tamayo (BMT)
