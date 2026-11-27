# Web API Design Workshop: Library Book Lending API

## Overview
Two-exercise workshop: (1) design an API from scratch, (2) refactor a bad API into best practices. Uses a simple library domain with enough depth to cover real design decisions.

---

## Features / Requirements
- **Books:** create, list, search, update, delete
- **Members:** create, get
- **Loans:** borrow, return, renew, list by member
- Pagination, filtering, sorting
- Validation and error handling

---

## Bad API (Exercise 2: Refactoring Starting Point)

**Key Antipatterns (15 total):**
1. Verbs in URLs (RPC-style): `/getAllBooks`, `/addBook`, etc.
2. Destructive GET: `GET /deleteBook?id=`, `GET /borrowBook?...`
3. POST for reads: `POST /searchBooks`
4. Wrong status codes: 200 for errors, 200 instead of 201
5. Inconsistent error formats: `{"error"}` vs `{"status":"fail","msg"}`
6. Unhandled exceptions (500 KeyError)
7. No validation (required fields, duplicates)
8. No pagination or filtering
9. IDs in query strings, not paths
10. String booleans (`"yes"`/`"no"`), hardcoded dates
11. Non-JSON response bodies
12. Mass assignment: clients can overwrite `id` or `available`
13. No versioning
14. Shared ID counter, no idempotency
15. Implicit state: returning twice isn't rejected

**Code:** See full implementation in chat history (Python/Flask, in-memory store)

---

## Best Practice API (Exercise 1: Target / Answer Key)

### Design Principles
- **Resources, not verbs:** `/v1/books`, `/v1/members`, `/v1/loans`
- **Correct HTTP methods:** GET (safe), POST (create), PATCH (update), DELETE (remove)
- **Proper status codes:**
  - 201 Created (with Location header)
  - 204 No Content (DELETE success)
  - 400 Bad Request
  - 404 Not Found
  - 409 Conflict (business logic violation)
  - 422 Validation Failed
- **Consistent error format:** RFC 7807 `problem+json`
- **Pagination & filtering:** query params (`?page=`, `?page_size=`, `?q=`, `?available=`, `?sort=`)
- **Sub-resources:** loans under members: `/v1/members/{id}/loans`
- **Versioning:** `/v1/` prefix
- **Read-only fields:** `id`, `available`, `status` cannot be overwritten
- **State via PATCH:** `{"status": "returned"}` or `{"renew": true}` for loan updates
- **Proper dates:** ISO format, computed from policy (not hardcoded)
- **Renewal limits:** enforced in API, queryable by client

### Key Endpoints

**Books:**
- `GET /v1/books?q=&available=&sort=&page=&page_size=` → list with search, filter, sort, pagination
- `POST /v1/books` → create (201, Location header)
- `GET /v1/books/{id}` → retrieve
- `PATCH /v1/books/{id}` → update (title, author only; whitelist, no mass assignment)
- `DELETE /v1/books/{id}` → delete (409 if on loan)

**Members:**
- `POST /v1/members` → create (201, checks for duplicate email)
- `GET /v1/members/{id}` → retrieve

**Loans (sub-resource of member):**
- `POST /v1/members/{id}/loans` → borrow (201, checks availability, sets due date)
- `GET /v1/members/{id}/loans?status=active` → list member's loans (filterable)
- `GET /v1/loans/{id}` → retrieve loan
- `PATCH /v1/loans/{id}` → update ({"status": "returned"} or {"renew": true})

### Error Response Format (RFC 7807)
```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "Book is already on loan",
  "errors": [
    {"field": "book_id", "message": "unavailable"}
  ]
}
```

**Code:** See full implementation in chat history (Python/Flask, in-memory store)

---

## Personas (Simplified)

### 1. **Sarah** – Circulation Librarian
- **Uses API:** Daily, at the desk
- **Needs:** Quick, reliable operations; clear error messages; proper status codes
- **Pain point (Bad API):** Vague 500 errors when something goes wrong; can't tell 404 from 409

### 2. **Marcus** – Collection Manager
- **Uses API:** Manage inventory (add, update, delete books); set policy
- **Needs:** Data validation; safe deletion (can't delete borrowed books); queryable catalog
- **Pain point (Bad API):** No way to know if deletion succeeded; can't filter/sort 100K books

### 3. **David** – Systems Admin
- **Uses API:** Debug issues, support Sarah & Marcus, document API
- **Needs:** Consistent error format; RESTful design; versioning
- **Pain point (Bad API):** Inconsistent errors, 500 crashes, no clear docs

---

## Group Review: Follow-Up Questions

### HTTP & Semantics
1. Why did you choose POST/GET/PATCH/DELETE for each endpoint?
2. Which endpoints are safe (read-only)? Which are idempotent?
3. Could you query books with GET instead of POST? Why or why not?

### Status Codes
4. What does 200 vs 201 vs 204 mean? When do you use each?
5. When would you return 400, 404, 409, 422? Give an example from your API for each.

### Error Responses
6. If a loan fails, is the error response format the same as a book creation error?
7. When a member tries to borrow an unavailable book, can a client programmatically distinguish that error from "member not found"?

### Validation & Constraints
8. What prevents creating a member with a blank name? A duplicate email? Who checks?
9. Can I update a book and accidentally change its ID? Should I be able to?
10. Where is the max renewal count enforced? In code? In the API response?

### Resource Design
11. Are loans sub-resources of members, or top-level, or both? How does that affect URLs?
12. If you want to list all overdue loans, what's your endpoint? Can you query by status?
13. Should deleting a member also delete their loans? Or return an error?

### Pagination & Scaling
14. What if the library has 100,000 books? How do you handle pagination?
15. Can you filter books by availability, genre, or search term in a single call?

### Edge Cases & State
16. What happens if a member tries to return a book that was never borrowed? Or return it twice?
17. Can a member borrow the same book twice? Should they?
18. If renewing fails (too many renewals), do you explain why?

### API Evolution
19. How will you change this API in 6 months without breaking clients?
20. If you add fines for overdue books, which endpoints change?

### Real-World Usage
21. Walk me through Sarah's workflow: she checks in 10 books at the desk. What API calls? In what order? What can go wrong?
22. Marcus needs a report: "Give me all books that have never been borrowed." Can your API do that?
23. If the network fails halfway through a borrow, what state is the system in? How does the client recover?

### Discussion Starters
24. What was your hardest design decision? Why?
25. If you could break backward compatibility, what would you change?
26. Which of the bad API's antipatterns did you *almost* make?

---

## Mapping: Bad → Good

| Bad | Good |
|---|---|
| `GET /getAllBooks` | `GET /v1/books?q=&sort=&page=&page_size=` |
| `POST /searchBooks` | Same: query params on collection GET |
| `GET /deleteBook?id=3` | `DELETE /v1/books/3` (204, or 409 if borrowed) |
| `GET /borrowBook?bookId&memberId` | `POST /v1/members/{id}/loans` (201, Location) |
| `POST /returnBook` | `PATCH /v1/loans/{id}` with `{"status":"returned"}` |
| 200 + `{"error"}` or `{"status":"fail"}` | Proper codes (404, 409, 422) + `problem+json` |
| `"yes"`/`"no"` | Boolean `available` |
| Hardcoded due date | Computed from policy + renewal limit |
| Update accepts any field | PATCH whitelists fields; `id`/`available` read-only |
| No versioning | `/v1/` prefix |

---

## Workshop Flow

### Exercise 1: Design (60–90 min)
- Divide into 3 groups
- Give each group: feature list + personas
- Task: Design endpoints, status codes, error format
- No coding yet; output is a spec (URL + method + response shape)

### Group Review & Discussion (30–45 min)
- Each group presents (5–10 min)
- Class asks follow-up questions (use question list above)
- Facilitator reveals best-practice version; compare

### Exercise 2: Refactoring (60+ min)
- Distribute bad API code
- Task: Find antipatterns, refactor to best practices
- Can compare their refactoring to provided best-practice version

### Extensions (if time)
- Add auth (API keys, Bearer tokens)
- Add `ETag`/`If-Match` for concurrency
- Add `Idempotency-Key` on POST
- Implement overdue fines
- Paginated search with sorting

---

## Code Artifacts

**Language:** Python + Flask (in-memory store)
**To run bad version:**
```bash
pip install flask
python bad_api.py
# GET http://localhost:5000/api/getAllBooks
```

**To run good version:**
```bash
pip install flask
python good_api.py
# GET http://localhost:5000/v1/books?q=&sort=title&page=1&page_size=20
```

Both are single-file implementations for simplicity. Full code is in chat history.
