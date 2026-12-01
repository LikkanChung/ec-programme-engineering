# Library API

This project is a workshop exercise: a library API deliberately designed with
poor API practices so participants can identify problems and refactor it.
It is not intended for production use.

The service manages books and tracks loans and returns for members.
There is no frontend, member management API, or overdue management.

## Workshop

Participants examine the bad API, discuss its design problems, and redesign
it using clearer resource names, HTTP methods, status codes, and error
responses. 

## Technology

- Node.js, Express.js, and TypeScript
- PostgreSQL with raw SQL queries
- Jest for unit tests

## Architecture

The service follows the URL shortener's backend structure, without a
frontend:

```text
API client -> Express routes -> services -> database module -> PostgreSQL
```

- **Routes** receive HTTP requests and send responses.
- **Services** handle book and loan operations.
- **Database module** manages the PostgreSQL connection and runs raw SQL
  queries.
- **PostgreSQL** stores books, members, and loans.

The layered structure keeps the code navigable for the workshop; the API
itself is intentionally badly designed and is the subject of the exercise.

### Project structure

```text
library-api/
├── backend/
│   ├── src/
│   │   ├── db/           # Database connection and queries
│   │   ├── routes/       # Book and loan API handlers
│   │   ├── services/     # Book and loan operations
│   │   └── index.ts      # Express application entry point
│   └── tests/            # Backend unit tests
├── database/
│   ├── Dockerfile        # PostgreSQL image
│   └── migrations/       # SQL schema migrations
│       ├── 001_initial_schema.sql
│       └── 002_sample_data.sql
├── docker-compose.yml    # Local PostgreSQL service
├── setup-local.sh        # Install, build, and run locally
└── README.md
```

The backend, initial schema, and sample data migrations are present. The database image
applies migrations on first initialization; there is no separate migration
runner.

## Database Schema

The initial [schema migration](database/migrations/001_initial_schema.sql)
defines basic book and member details and loan history:

```sql
CREATE TABLE books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  isbn VARCHAR(20) UNIQUE,
  total_copies INT NOT NULL DEFAULT 1 CHECK (total_copies >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE members (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL
);

CREATE TABLE loans (
  id SERIAL PRIMARY KEY,
  book_id INT NOT NULL REFERENCES books(id),
  member_id INT NOT NULL REFERENCES members(id),
  borrowed_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  returned_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

Each loan references a book and a member. An unreturned loan has a `NULL`
`returned_date`. Members must be inserted into the database separately; the
API does not manage them.

`total_copies` records the library's total holdings for a book, including
copies on loan. It defaults to 1 and cannot be negative. Loans do not change
this total or identify individual physical copies.

Non-null ISBNs are unique, preventing duplicate records for the same ISBN.
Multiple books may have no ISBN (`NULL`); titles and authors are not unique
because different editions can share them.

### Sample data scenarios

The [sample data migration](database/migrations/002_sample_data.sql) inserts
six book records using set texts from the
[AQA GCSE English Literature specification](https://www.aqa.org.uk/subjects/english/gcse/english-8702/specification/subject-content/shakespeare-and-the-19th-century-novel),
four fictional members, and six loans:

- Books 5 and 6 have never been borrowed; book 5 has no ISBN.
- Book 1 has three copies and one active loan; book 2 has one copy on loan.
- Book 6 has zero copies, representing a retained catalogue entry.
- Loan 1 is returned; member 1 has borrowed the same book again in loan 2.
- Member 1 has two active loans (2 and 3).
- Book 3 has one copy but two active loans (4 and 5) for different members,
  illustrating the missing availability checks.
- Book 4 has only returned loan history (loan 6).
- Member 4 has no loan history.

The migration advances the ID sequences so new API-created records do not
collide with sample IDs. It is intended to run once after the initial schema
on a new workshop database.

## REST API

| Method and path | Purpose |
| --- | --- |
| `GET /api/v1/getAllBooks` | List books |
| `POST /api/v1/searchBooks` | Search books |
| `POST /api/v1/addBook` | Add a book |
| `POST /api/v1/updateBook?id=...` | Update a book |
| `GET /api/v1/deleteBook?id=...` | Delete a book |
| `GET /api/v1/getAllLoans` | List loans |
| `GET /api/v1/borrowBook?bookId=...&memberId=...` | Create a loan |
| `POST /api/v1/returnBook` | Return a loaned book |

All service endpoints use the `/api/v1/` prefix; the previous unversioned `/api/` paths are
no longer available.

The intentional problems include verbs in paths, IDs in query strings,
state-changing GET requests, POST for a read, inconsistent error formats,
errors returned with status 200, missing validation and pagination, and
clients being able to overwrite fields they should not control. Participants
should identify these and discuss safer alternatives.

`searchBooks` takes a JSON body such as `{"query":"title"}`; `addBook` takes
`title`, `author`, and optional `isbn` and `total_copies` fields.
`updateBook` takes the fields to
change in its JSON body, including `id` and timestamps. `returnBook` takes
`{"id":1}`. A successful book deletion returns plain text. The database
still enforces its schema constraints, and database failures return a 500.
Repeated returns and multiple loans for the same book are not rejected.

## Backend configuration

### Set up and run locally

Prerequisites: Node.js 20+ with npm on your PATH, and a running Docker daemon
with Docker Compose supporting `up --wait`.

From the repository root:

```bash
./library-api/setup-local.sh
```

The script installs dependencies, builds the backend, and starts PostgreSQL
with the schema and sample data before running the API in the foreground.
Swagger UI is at `http://localhost:3000/api-docs`. The database is published
only on the loopback interface at port 5433, using the workshop-only username
and password `postgres` and database name `library`.

Override ports if needed:

```bash
PORT=3001 DB_PORT=5434 ./library-api/setup-local.sh
```

The script sets `DATABASE_URL` to its local database. Ctrl+C stops the API;
stop the database separately with `docker compose down` from `library-api/`.
Database data persists in a Docker volume. Re-running setup does not reapply
migrations to an existing database.

Set `DATABASE_URL` to a PostgreSQL connection string before starting the
backend. `PORT` is optional and defaults to `3000`. Prepare the database
before using the API.

From `backend/`, `npm run build` compiles the service and `npm test` runs
unit tests without starting the server. `npm run dev` starts the development
server after dependencies are installed and the database is prepared.

## Swagger documentation

When the backend is running, Swagger UI is available at `/api-docs`
(normally `http://localhost:3000/api-docs`). The OpenAPI document is served at
`/openapi.json` and maintained in [backend/src/openapi.json](backend/src/openapi.json).

The specification documents the intentionally bad API as implemented.
Swagger does not add request validation or change endpoint behavior.
**Try it out executes real requests: even GET requests can delete books or
create loans.** Use only a disposable workshop database.

The setup script installs Swagger dependencies along with the backend dependencies.

## Database image

Build the PostgreSQL image from the `library-api/` directory:

```bash
docker build -t library-api-db ./database
```

When starting a container, set `POSTGRES_PASSWORD` and optionally
`POSTGRES_USER` and `POSTGRES_DB`. The PostgreSQL entrypoint runs the SQL
files in `database/migrations/` in filename order when initializing an empty
data directory. It does not rerun them on an existing database; later schema
changes must be applied separately.
