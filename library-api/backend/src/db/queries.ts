import pool from './pool';

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string | null;
  total_copies: number;
  created_at: Date;
  updated_at: Date;
}

export interface Loan {
  id: number;
  book_id: number;
  member_id: number;
  borrowed_date: Date;
  returned_date: Date | null;
  created_at: Date;
  updated_at: Date;
}

export type BookFields = Partial<Record<keyof Book, unknown>>;

const bookColumns: (keyof Book)[] = [
  'id', 'title', 'author', 'isbn', 'total_copies', 'created_at', 'updated_at',
];

export async function listBooks(): Promise<Book[]> {
  return (await pool.query<Book>('SELECT * FROM books ORDER BY id')).rows;
}

export async function searchBooks(query: unknown): Promise<Book[]> {
  const result = await pool.query<Book>(
    'SELECT * FROM books WHERE title ILIKE $1 OR author ILIKE $1 ORDER BY id',
    [`%${String(query ?? '')}%`],
  );
  return result.rows;
}

export async function addBook(fields: BookFields): Promise<Book> {
  const result = await pool.query<Book>(
    'INSERT INTO books (title, author, isbn, total_copies) VALUES ($1, $2, $3, $4) RETURNING *',
    [fields.title, fields.author, fields.isbn ?? null,
      fields.total_copies === undefined ? 1 : fields.total_copies],
  );
  return result.rows[0];
}

export async function updateBook(id: unknown, fields: BookFields): Promise<Book | undefined> {
  const columns = bookColumns.filter((column) => Object.hasOwn(fields, column));
  if (columns.length === 0) {
    return undefined;
  }

  const assignments = columns.map((column, index) => `${column} = $${index + 1}`);
  const values = columns.map((column) => fields[column]);
  const result = await pool.query<Book>(
    `UPDATE books SET ${assignments.join(', ')} WHERE id = $${values.length + 1} RETURNING *`,
    [...values, id],
  );
  return result.rows[0];
}

export async function deleteBook(id: unknown): Promise<Book | undefined> {
  const result = await pool.query<Book>('DELETE FROM books WHERE id = $1 RETURNING *', [id]);
  return result.rows[0];
}

export async function listLoans(): Promise<Loan[]> {
  return (await pool.query<Loan>('SELECT * FROM loans ORDER BY id')).rows;
}

export async function borrowBook(bookId: unknown, memberId: unknown): Promise<Loan> {
  const result = await pool.query<Loan>(
    'INSERT INTO loans (book_id, member_id) VALUES ($1, $2) RETURNING *',
    [bookId, memberId],
  );
  return result.rows[0];
}

export async function returnBook(id: unknown): Promise<Loan | undefined> {
  const result = await pool.query<Loan>(
    'UPDATE loans SET returned_date = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
    [id],
  );
  return result.rows[0];
}
