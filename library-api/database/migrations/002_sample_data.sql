BEGIN;

INSERT INTO books (id, title, author, isbn, total_copies) VALUES
  (1, 'A Christmas Carol', 'Charles Dickens', '9780141324524', 3),
  (2, 'Pride and Prejudice', 'Jane Austen', '9780141439518', 1),
  (3, 'The Strange Case of Dr Jekyll and Mr Hyde', 'Robert Louis Stevenson', '9780141439730', 1),
  (4, 'Frankenstein', 'Mary Shelley', '9780141439471', 2),
  (5, 'Macbeth', 'William Shakespeare', NULL, 5),
  (6, 'Great Expectations', 'Charles Dickens', '9780141439563', 0);

INSERT INTO members (id, name) VALUES
  (1, 'Taylor Green'),
  (2, 'Casey Brooks'),
  (3, 'Jamie Woods'),
  (4, 'Robin Hill');

-- Returned history, repeat borrowing, and conflicting active loans.
INSERT INTO loans (
  id, book_id, member_id, borrowed_date, returned_date, created_at, updated_at
) VALUES
  (1, 1, 1, '2026-10-01 10:00:00', '2026-10-08 14:00:00',
   '2026-10-01 10:00:00', '2026-10-08 14:00:00'),
  (2, 1, 1, '2026-10-15 10:00:00', NULL,
   '2026-10-15 10:00:00', '2026-10-15 10:00:00'),
  (3, 2, 1, '2026-10-16 11:00:00', NULL,
   '2026-10-16 11:00:00', '2026-10-16 11:00:00'),
  (4, 3, 2, '2026-10-17 09:00:00', NULL,
   '2026-10-17 09:00:00', '2026-10-17 09:00:00'),
  (5, 3, 3, '2026-10-18 12:00:00', NULL,
   '2026-10-18 12:00:00', '2026-10-18 12:00:00'),
  (6, 4, 2, '2026-10-02 09:00:00', '2026-10-09 15:00:00',
   '2026-10-02 09:00:00', '2026-10-09 15:00:00');

-- Keep generated IDs above the explicitly assigned sample IDs.
SELECT setval(pg_get_serial_sequence('books', 'id'), (SELECT MAX(id) FROM books));
SELECT setval(pg_get_serial_sequence('members', 'id'), (SELECT MAX(id) FROM members));
SELECT setval(pg_get_serial_sequence('loans', 'id'), (SELECT MAX(id) FROM loans));

COMMIT;
