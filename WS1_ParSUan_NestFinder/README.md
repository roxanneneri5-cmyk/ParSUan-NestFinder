# ParSUan NestFinder – A Full-Stack CRUD Web Application

## Project Description and Purpose

ParSUan NestFinder is a student project for managing property listings near Partido State University – Goa Campus. Its current web application provides a React interface for viewing, searching, filtering, adding, editing, and deleting property records through an Express API backed by PostgreSQL.

The database design covers a larger accommodation platform, but the currently implemented API manages the `properties` table and provides read-only owner and campus lookups. Student/owner authentication, room management, inquiries, favorites, reviews, and other features described in the broader project brief are not implemented by the current API.

## Main Features

- **Property listing:** Load property records from the API, ordered newest ID first.
- **Search and filtering:** Search names, addresses, and landmark directions; filter by status, gender policy, and owner.
- **Property details:** View property, owner, campus, location coordinates, rules, curfew, gender policy, and description.
- **Add property:** Submit a property form with owner and campus lookup options.
- **Edit property:** Load an existing record into the same reusable form and submit changes.
- **Delete with confirmation:** Confirm before deleting. The API can refuse deletion when related inquiries or stays prevent it.
- **Client-side and server-side validation:** The browser validates form values, and the API validates them again before database writes.
- **Loading, empty, error, and success states:** The interface displays request status, validation feedback, and operation messages.
- **Responsive and keyboard-accessible interface:** The property table adapts for narrow screens; the app includes a skip link, visible focus styles, and focus management when navigating between pages.

## Technologies Used

- **Frontend:** React 19, React DOM, Vite 6, and `@vitejs/plugin-react`
- **Backend:** Node.js 18 or later, Express 5, `pg`, `cors`, and `dotenv`
- **Database:** PostgreSQL through Supabase
- **Original database source:** MySQL 8.0.16 or later with InnoDB
- **Tests:** Node.js built-in test runner (`node --test`)

The frontend sends requests to the Express API; it does not connect directly to Supabase.

## Project Folder Structure

```text
WS1_ParSUan_NestFinder/
├── client/
│   ├── src/main.jsx
│   ├── App.jsx
│   ├── api.js
│   ├── router.js
│   ├── format.js
│   ├── validation.js
│   ├── styles.css
│   ├── index.html
│   ├── vite.config.js
│   ├── components/
│   ├── hooks/
│   ├── pages/
│   ├── test/
│   ├── package.json
│   └── package-lock.json
├── server/
│   ├── index.js
│   ├── routes.js
│   ├── propertyHandlers.js
│   ├── lookupHandlers.js
│   ├── validation.js
│   ├── db.js
│   ├── test/
│   ├── .env.example
│   ├── env.example
│   ├── package.json
│   └── package-lock.json
├── database/
│   ├── db_project.sql
│   ├── supabase_schema.sql
│   ├── supabase_data.sql
│   ├── schema.sql
│   └── seed.sql
├── docs/
├── prototype/css/
├── .gitignore
└── SS*.png
```

`database/schema.sql` and `database/seed.sql` are empty in the current workspace. Use the Supabase-specific SQL files for the PostgreSQL setup. The root `SS*.png` files are screenshots of the static HTML/CSS prototype, not verified screenshots of the current React interface.

## Database Information

The original MySQL script creates a database named `parsuan_nestfinder` and defines 16 tables. `database/supabase_schema.sql` is the PostgreSQL conversion intended for a Supabase project. It includes PostgreSQL versions of the business-rule triggers and distance view and enables row-level security on the tables.

The 16 tables are:

`users`, `students`, `owners`, `campuses`, `properties`, `rooms`, `inclusions`, `room_inclusions`, `property_photos`, `favorites`, `inquiries`, `stays`, `reports`, `reviews`, `review_replies`, and `notifications`.

The current Express API uses:

- `properties` for property CRUD.
- `owners` and `campuses` for the form lookup endpoints.
- `users` to display an owner’s name in property and owner lookup results.

The remaining schema tables belong to the broader database design; the current API does not expose CRUD routes for them.

### Sample Data

`database/supabase_data.sql` inserts fictional sample records in foreign-key order. It includes the original five property records plus ten additional fictional properties, for 15 property records in total, along with related sample records. Sample password-hash values are placeholders and are not usable credentials.

## Database Setup Instructions

1. Create or select a Supabase project and open its **SQL Editor**.
2. Use an empty database/schema for the initial setup. `supabase_schema.sql` creates tables and other objects; run it once.
3. Execute `database/supabase_schema.sql` and confirm it completes successfully.
4. Only after the schema succeeds, execute `database/supabase_data.sql` to insert the sample records.
5. Do **not** re-import the sample-data script into an already populated database. It inserts fixed IDs and can fail on duplicate keys or other constraints.

The original `database/db_project.sql` is for MySQL, not Supabase PostgreSQL. It contains `DROP DATABASE IF EXISTS parsuan_nestfinder`; do not run it against a database whose contents must be preserved. Use the Supabase-specific files for the PostgreSQL setup.

## Environment Variables

The backend reads environment variables through `dotenv`. The client reads `VITE_API_URL` through Vite. Never put database credentials or other secrets in frontend variables; Vite variables are available to browser code.

### Backend

From the `server/` directory, create a local `.env` from the provided example:

```powershell
Copy-Item .env.example .env
```

On macOS or Linux, use `cp .env.example .env`. Then set:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string for the Supabase database. Use the project’s connection details; do not commit the value. |
| `CLIENT_URL` | The single frontend origin allowed by the Express CORS configuration. The local default is `http://localhost:5173`. |
| `PORT` | Local Express listening port. The default is `3000`; the server does not call `listen()` when `VERCEL` is set. |

`server/.env.example` is the dot-prefixed example used by the server’s setup message. `server/env.example` is also present, but dotenv does not load that filename automatically.

### Frontend

`client/api.js` uses `http://localhost:3000` when `VITE_API_URL` is unset. To configure a different API origin, create `client/.env.local` manually:

```dotenv
VITE_API_URL=http://localhost:3000
```

Set this to the API origin only; the client appends `/api`. No client `.env.example` is present in the repository.

## API Documentation

The Express application mounts its router at `/api`. The implemented endpoints are:

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/properties` | List properties. Optional query parameters: `q`, `status`, `gender_policy`, and `owner_id`. Search covers property name, address, and landmark directions. |
| `GET` | `/api/properties/:id` | Retrieve one property by ID. |
| `POST` | `/api/properties` | Create a property from a validated JSON body. Returns `201` and the created record. |
| `PUT` | `/api/properties/:id` | Replace the editable property fields with a validated JSON body. |
| `DELETE` | `/api/properties/:id` | Delete a property. Returns `204` on success; related inquiries or stays can block deletion. |
| `GET` | `/api/owners` | List owner IDs, names, and verification statuses for lookups. |
| `GET` | `/api/campuses` | List campus IDs and names for lookups. |

The property JSON fields are `owner_id`, `campus_id`, `name`, `address`, `latitude`, `longitude`, `landmark_directions`, `rules`, `curfew`, `gender_policy`, `description`, and `status`. Optional text and curfew fields can be `null`.

Validation errors return `400` with an `error`, an `errors` array, and field messages in `fields`. Invalid or missing property IDs return `404`. Server/database errors return generic messages; technical details are logged by the server.

## Local Installation and Running Instructions

Install Node.js 18 or later. Dependencies are managed separately in `client/` and `server/`.

### Start the backend

```powershell
cd server
npm install
Copy-Item .env.example .env
# Fill in DATABASE_URL in server/.env before starting.
npm run dev
```

The server’s package scripts also provide `npm start` for `node index.js`. The local API base is `http://localhost:3000`, with routes under `http://localhost:3000/api`.

### Start the frontend

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

The Vite development server is normally available at `http://localhost:5173/`. The backend’s default `CLIENT_URL` allows this origin.

## Testing Instructions

Run the backend tests from `server/`:

```powershell
cd server
npm test
```

Run the frontend tests and production build from `client/`:

```powershell
cd client
npm test
npm run build
```

Both test scripts use Node’s built-in test runner. The backend handler tests use a fake database pool; they do not prove that SQL has been run successfully against a live Supabase database.

## Deployment Information

No Vercel configuration file or deployed URL was found in the repository. The Express entry point exports the app and skips starting its own listener when `VERCEL` is set, but that alone does not provide a complete, verified Vercel deployment configuration. Deployment has not been verified.

- Frontend URL: **[Not deployed]**
- API URL: **[Not deployed]**

If deployment is configured later, set the backend `CLIENT_URL` to the deployed frontend origin and set the frontend `VITE_API_URL` to the deployed API origin. Do not publish either placeholder as a real URL.

## Security Notes

- Never commit `.env` files, connection strings, passwords, or other credentials. The root `.gitignore` excludes `.env` and `.env.*` files while allowing `.env.example`.
- Example environment files may be committed only when they contain placeholders, not real credentials.
- Property SQL statements use parameterized queries; user input is passed separately from SQL text.
- The server validates property request bodies and IDs even when the browser has already validated them.
- API error responses are generic for server/database failures; technical details are logged server-side.
- The current routes do not include authentication or role-based authorization. Do not expose this CRUD API publicly as a secured, role-restricted service without adding and verifying access controls.

## Screenshots

Add current screenshots of the React application in the placeholders below. The existing root screenshots show the static prototype and should not be presented as captures of the current React UI.

| Screen | Screenshot |
|---|---|
| Desktop property list | `[Add current React screenshot]` |
| Property detail | `[Add current React screenshot]` |
| Add/edit property form | `[Add current React screenshot]` |
| Mobile property list (360px or wider) | `[Add current React screenshot]` |

## Author Information

- **Author(s):** [Add the actual author name(s) or team]
- **Course / section:** [Add if required for submission]
