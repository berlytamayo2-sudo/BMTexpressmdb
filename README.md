# Student Management API

## Description

A modular backend application developed using Node.js, Express.js, and MongoDB (with Mongoose) for **Elective 3 — Module 8: Backend Application Development**. The application provides complete CRUD operations for managing student records along with centralized error handling, environment configuration, and a web interface.

## Features

- Add Student (`POST /api/students`)
- View All Students (`GET /api/students`)
- View Student by ID (`GET /api/students/:id`)
- Update Student (`PUT /api/students/:id`)
- Delete Student (`DELETE /api/students/:id`)
- Centralized error handling for invalid IDs, validation errors, duplicate emails, invalid JSON, and unknown endpoints
- Modular MVC-style folder organization (`config`, `controllers`, `middleware`, `models`, `routes`)

## Technologies Used

- Node.js
- Express.js
- MongoDB
- Mongoose
- dotenv
- Postman (API testing)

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
│   └── Student.js            # Mongoose schema and Student model
├── public/                   # Frontend web interface (HTML/CSS/JS)
├── routes/
│   └── studentRoutes.js      # Express Router for /api/students
├── tests/
│   └── students.test.js      # Automated API & database test suite
├── archive/                  # Previous activity files kept separate
├── .env                      # Environment variables (ignored by Git)
├── .gitignore                # Files excluded from Git commits
├── app.js                    # Main Express application entry point
├── package.json              # Project metadata, dependencies, and scripts
└── README.md                 # Project documentation
```

## Installation

1. Clone or download the project.
2. Open the project directory in your terminal.
3. Install dependencies:

```powershell
npm install
```

*(On Windows PowerShell with script execution restrictions, use `npm.cmd install`.)*

## Environment Configuration

Create a `.env` file in the root directory:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/BMT_studentdb
```

## Run the Application

Ensure MongoDB is running, then start the server:

```powershell
npm start
```

Or run with Nodemon in development (if installed):

```powershell
npm run dev
```

When started successfully, the terminal displays:

```text
MongoDB Connected Successfully
Server running on port 3000
```

- Open **http://localhost:3000/** in a browser to use the Student Management UI.
- Send requests to **http://localhost:3000/api/students** in Postman to test the REST API.

## API Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | `/` | API status message (JSON) or Web UI (Browser) | 200 |
| GET | `/api/students` | Retrieve all students | 200 |
| GET | `/api/students/:id` | Retrieve one student by ID | 200 |
| POST | `/api/students` | Create a new student | 201 |
| PUT | `/api/students/:id` | Update a student by ID | 200 |
| DELETE | `/api/students/:id` | Delete a student by ID | 200 |

### Sample Request Body (`POST` / `PUT`)

```json
{
  "name": "Juan Dela Cruz",
  "email": "juan@gmail.com",
  "course": "BSIT",
  "yearLevel": 3
}
```

## Database Documentation

- **Database:** `BMT_studentdb`
- **Collection:** `students`

| Field | Data Type | Validation / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Unique document identifier (auto-generated) |
| `name` | String | Required, trimmed |
| `email` | String | Required, unique index, lowercase, trimmed |
| `course` | String | Required, trimmed |
| `yearLevel` | Number | Required, min: 1, max: 5 |
| `createdAt` | Date | Automatically added via `timestamps: true` |
| `updatedAt` | Date | Automatically added via `timestamps: true` |

## Testing Documentation

Run the automated test suite:

```powershell
npm test
```

| Test ID | Feature | Expected Result |
| --- | --- | --- |
| TC-01 | Create Student | Student is registered (`201`) and stored in MongoDB |
| TC-02 | View Students | All registered students are returned with `count` and `data` (`200`) |
| TC-03 | View Student by ID | Correct student record is returned (`200`) |
| TC-04 | Update Student | Student record is modified (`200`) |
| TC-05 | Delete Student | Student record is deleted (`200`) |
| TC-06 | Invalid Student ID | Returns `400` (`Invalid resource ID`) or `404` (`Student not found`) |
| TC-07 | Missing / Invalid Field | Returns `400` (`Validation failed`) |
| TC-08 | Duplicate Email | Returns `409` (`Duplicate value is not allowed`) |
| TC-09 | Invalid API Route | Returns `404` (`API endpoint not found`) |

## Author

Student Developer
