# ParSUan NestFinder

### A Full-Stack CRUD Web Application

**ParSUan NestFinder** is a web-based property listing management system developed for the Partido State University – Goa Campus community. It allows users to view, search, filter, add, edit, and delete property listings through a React frontend connected to a Node.js and Express REST API and a Supabase PostgreSQL database.

The project focuses on the `properties` table from the original ParSUan NestFinder database project. Supporting tables such as `owners` and `campuses` provide lookup information for property records.

## Live Application

- **Frontend:** [https://par-s-uan-nest-finder.vercel.app/](https://par-s-uan-nest-finder.vercel.app/)
- **Backend API:** [https://par-s-uan-nest-finder-jhfn.vercel.app/](https://par-s-uan-nest-finder-jhfn.vercel.app/)
- **Properties API:** [https://par-s-uan-nest-finder-jhfn.vercel.app/api/properties](https://par-s-uan-nest-finder-jhfn.vercel.app/api/properties)
- **GitHub Repository:** [https://github.com/roxanneneri5-cmyk/ParSUan-NestFinder](https://github.com/roxanneneri5-cmyk/ParSUan-NestFinder)

The deployed frontend communicates with the Express API, which connects to the Supabase PostgreSQL database. The application was tested using the hosted environment, including property creation, editing, deletion, searching, and filtering.

## Main Features

- **Property Listing:** Displays property records retrieved from the Express API.
- **Search:** Searches property names, addresses, and landmark directions.
- **Filtering:** Filters properties based on status, gender policy, and owner.
- **Property Details:** Displays complete property information, including owner, campus, location, rules, curfew, gender policy, and description.
- **Add Property:** Creates new property records using a validated form.
- **Edit Property:** Updates existing property records using pre-filled form values.
- **Delete Property:** Deletes property records after user confirmation. Deletion may be restricted when related inquiry or stay records exist.
- **Form Validation:** Checks required fields and valid input in both the frontend and backend.
- **Feedback States:** Provides loading, empty, error, validation, and success messages.
- **Responsive Interface:** Supports desktop and mobile screen sizes, including a 360px viewport.
- **Keyboard Accessibility:** Includes visible focus styles, labels, and keyboard navigation support.

## Technologies Used

| Area                  | Technology                            |
| --------------------- | ------------------------------------- |
| Frontend              | React 19                              |
| Build Tool            | Vite 6                                |
| Backend               | Node.js and Express 5                 |
| Database              | PostgreSQL                            |
| Database Hosting      | Supabase                              |
| Database Driver       | `pg`                                  |
| API Communication     | REST API and JSON                     |
| Cross-Origin Requests | CORS                                  |
| Environment Variables | dotenv and Vite environment variables |
| Testing               | Node.js built-in test runner          |
| Frontend Hosting      | Vercel                                |
| Backend Hosting       | Vercel                                |
| Version Control       | Git and GitHub                        |

The React application communicates with the Express API. It does not connect directly to Supabase or use the Supabase JavaScript client library.

## Project Folder Structure

```text
WS1_ParSUan_NestFinder/
│
├── client/
│   ├── src/
│   │   └── main.jsx
│   ├── App.jsx
│   ├── api.js
│   ├── router.js
│   ├── format.js
│   ├── validation.js
│   ├── styles.css
│   ├── index.html
│   ├── components/
│   ├── hooks/
│   ├── pages/
│   ├── test/
│   ├── package.json
│   └── package-lock.json
│
├── server/
│   ├── index.js
│   ├── routes.js
│   ├── propertyHandlers.js
│   ├── lookupHandlers.js
│   ├── validation.js
│   ├── db.js
│   ├── test/
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
│
├── database/
│   ├── db_project.sql
│   ├── supabase_schema.sql
│   └── supabase_data.sql
│
├── docs/
├── .gitignore
└── README.md
```

*Note: The folder structure above describes the main project files. Check the actual repository for additional files and folders.*

## Database Information

The project uses the original ParSUan NestFinder database design, converted from MySQL to PostgreSQL for deployment through Supabase.

The original database contains 16 tables:

1. `users`
2. `students`
3. `owners`
4. `campuses`
5. `properties`
6. `rooms`
7. `inclusions`
8. `room_inclusions`
9. `property_photos`
10. `favorites`
11. `inquiries`
12. `stays`
13. `reports`
14. `reviews`
15. `review_replies`
16. `notifications`

### Major Table

The selected major table for the Week 18 CRUD application is:

**`properties`**

This table stores the property listing information managed by the application.

Its editable fields include:

- `owner_id`
- `campus_id`
- `name`
- `address`
- `latitude`
- `longitude`
- `landmark_directions`
- `rules`
- `curfew`
- `gender_policy`
- `description`
- `status`

### Supporting Tables

The application uses the following supporting tables for read-only lookup information:

- `owners` – provides owner information for property records.
- `campuses` – provides campus information for property records.
- `users` – provides the owner's name through the database relationship.

The current Week 18 API focuses on property CRUD. The other database tables remain part of the broader database design and are not exposed as CRUD modules in this application.

### Database Files

| File                           | Purpose                               |
| ------------------------------ | ------------------------------------- |
| `database/db_project.sql`      | Original MySQL database export        |
| `database/supabase_schema.sql` | PostgreSQL schema for Supabase        |
| `database/supabase_data.sql`   | Sample data for the Supabase database |

The converted PostgreSQL schema includes the database tables, triggers, distance view, and row-level security configuration.

The Supabase database contains 15 property records, including the original property records and additional fictional sample properties.

**Important:** Do not run the seed script again on an already populated database because it uses fixed IDs and may cause duplicate-key errors.

## Database Setup Instructions

1. Create or select a Supabase project.
2. Open the Supabase SQL Editor.
3. Execute `database/supabase_schema.sql` to create the PostgreSQL database structure.
4. After the schema is successfully created, execute `database/supabase_data.sql` to insert the sample data.
5. Verify the tables and records using the Supabase Table Editor.

The original `db_project.sql` is intended for MySQL. Use the Supabase-specific SQL files for PostgreSQL setup.

## Environment Variables

The project uses environment variables to keep database credentials and deployment configuration outside the source code.

Never commit actual database passwords, connection strings, or secret values to GitHub.

### Backend Environment Variables

Create a `.env` file inside the `server/` directory using `.env.example`.

```env
DATABASE_URL=your_supabase_postgresql_connection_string
CLIENT_URL=http://localhost:5173
PORT=3000
```

| Variable       | Description                                               |
| -------------- | --------------------------------------------------------- |
| `DATABASE_URL` | Supabase PostgreSQL connection string                     |
| `CLIENT_URL`   | Frontend origin allowed by the Express CORS configuration |
| `PORT`         | Local backend port; defaults to 3000                      |

For the hosted backend, configure the corresponding environment variables in Vercel.

### Frontend Environment Variable

The frontend uses:

```env
VITE_API_URL=http://localhost:3000
```

For the deployed frontend, `VITE_API_URL` must point to the deployed backend origin.

Do not place database credentials or private secrets in frontend environment variables.

## API Documentation

The backend uses a REST API built with Express. All API routes are mounted under `/api`.

### Property CRUD Routes

| Method | Endpoint              | Description                 | Success Response |
| ------ | --------------------- | --------------------------- | ---------------- |
| GET    | `/api/properties`     | Retrieves the property list | 200              |
| GET    | `/api/properties/:id` | Retrieves one property      | 200              |
| POST   | `/api/properties`     | Creates a property          | 201              |
| PUT    | `/api/properties/:id` | Updates a property          | 200              |
| DELETE | `/api/properties/:id` | Deletes a property          | 204              |

### Lookup Routes

| Method | Endpoint        | Description                                     |
| ------ | --------------- | ----------------------------------------------- |
| GET    | `/api/owners`   | Retrieves owner information for lookup options  |
| GET    | `/api/campuses` | Retrieves campus information for lookup options |

### API Validation and Error Handling

The API validates incoming property data before performing database operations.

- Invalid property data returns HTTP `400`.
- Invalid or missing property IDs return HTTP `404`.
- Missing property records return HTTP `404`.
- Successful property creation returns HTTP `201`.
- Successful deletion returns HTTP `204`.
- Server and database errors return generic error messages while technical details are logged on the server.

## Security Implementation

The project follows the security requirements of the Week 17 and Week 18 activities.

- **Parameterized SQL Queries:** Database queries use PostgreSQL placeholders such as `$1`, `$2`, and `$3` to prevent SQL injection.
- **Environment Variables:** Database credentials are stored in environment variables instead of being hardcoded in the source code.
- **Server-Side Validation:** The Express API validates property data even when the frontend has already performed validation.
- **Positive ID Validation:** Property IDs are checked before being used in database queries.
- **Generic Error Responses:** Technical database details are not returned directly to the frontend.
- **Safe React Rendering:** User-provided values are displayed using normal React rendering rather than `dangerouslySetInnerHTML`.
- **Git Ignore:** Local `.env` files are excluded from Git tracking.

**Authentication note:** The current Week 18 property CRUD API does not implement authentication or role-based authorization. It should not be described as a secured, role-restricted property management service.

## Local Installation and Running Instructions

### Prerequisites

Install the following:

- Node.js 18 or later
- npm
- Git
- A Supabase PostgreSQL project with the required schema and data

### 1. Clone the Repository

```bash
git clone https://github.com/roxanneneri5-cmyk/ParSUan-NestFinder.git
```

Open the project folder:

```bash
cd ParSUan-NestFinder/WS1_ParSUan_NestFinder
```

*If the repository folder structure changes, navigate to the directory containing `client/`, `server/`, and `database/`.*

### 2. Configure and Start the Backend

Open a terminal:

```bash
cd server
npm install
```

Create the local environment file:

```powershell
Copy-Item .env.example .env
```

Add your Supabase PostgreSQL connection string to `server/.env`.

Start the backend:

```bash
npm run dev
```

The local API runs at:

```text
http://localhost:3000
```

### 3. Configure and Start the Frontend

Open a second terminal:

```bash
cd client
npm install
```

If needed, create `client/.env.local` and configure the local API URL:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

The Vite development server is normally available at:

```text
http://localhost:5173
```

The frontend will communicate with the local Express API.

## Testing Instructions

### Backend Tests

Run the backend tests inside the `server/` directory:

```bash
npm test
```

The backend automated tests include handler tests using a fake database pool. These tests check application logic but are separate from live Supabase integration testing.

### Frontend Tests

Run the frontend tests inside the `client/` directory:

```bash
npm test
```

### Production Build

Run the production build:

```bash
npm run build
```

The build output is generated in the frontend `dist/` directory.

The application was also tested with the deployed Supabase database, including property creation, viewing, updating, and deletion using a temporary test record.

## Deployment Information

The project is deployed using Vercel for both the React frontend and Express backend.

### Frontend Deployment

The React application is hosted at:

[https://par-s-uan-nest-finder.vercel.app/](https://par-s-uan-nest-finder.vercel.app/)

### Backend Deployment

The Express API is hosted at:

[https://par-s-uan-nest-finder-jhfn.vercel.app/](https://par-s-uan-nest-finder-jhfn.vercel.app/)

### Supabase Database

The backend connects to the Supabase PostgreSQL database through the `pg` package and the `DATABASE_URL` environment variable.

The frontend communicates with the backend using the configured `VITE_API_URL`.

The backend uses `CLIENT_URL` to allow requests from the deployed frontend.

**Deployment note:** Do not publish database connection strings, passwords, or other private environment variable values in this README.

## Screenshots

Add screenshots of the actual deployed React application in the following locations:

| Screenshot                     | File                                     |
| ------------------------------ | ---------------------------------------- |
| Desktop Properties List        | `screenshots/01-properties.png`          |
| Property Details               | `screenshots/02-property-details.png`    |
| Add Property Form              | `screenshots/03-add-property.png`        |
| Edit Property Form             | `screenshots/04-edit-property.png`       |
| Delete Confirmation            | `screenshots/05-delete-confirmation.png` |
| Validation Message             | `screenshots/06-validation.png`          |
| Mobile Properties View (360px) | `screenshots/07-mobile-properties.png`   |

Use actual screenshots of the current React application, not the old static HTML/CSS prototype.

## Project Scope and Limitations

The current Week 18 implementation focuses on the `properties` table and its CRUD operations.

The following broader platform features are not included in the current Week 18 API implementation:

- Student and owner authentication
- Room management
- Roommate matching
- Favorites
- Inquiries and rental applications
- Reviews and review replies
- Other administrative management modules

These features belong to the broader ParSUan NestFinder database design and should not be presented as completed features of the current CRUD application.

## Author Information

- **Project:** ParSUan NestFinder
- **Course:** Web Systems and Technologies
- **Program:** Bachelor of Science in Information Technology
- **Section:** BSIT 3B
- **Institution:** Partido State University
- **Academic Year:** 2026–2027, 1st Semester

**Author:**
Roxanne N. Senita - BSIT 3B

---

*ParSUan NestFinder – A Full-Stack CRUD Web Application developed for the Week 18 Final Project.*
