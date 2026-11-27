import pool from '../src/db/pool';
import * as queries from '../src/db/queries';

jest.mock('../src/db/pool', () => ({
  __esModule: true,
  default: { query: jest.fn() },
}));

const query = pool.query as jest.Mock;

beforeEach(() => {
  query.mockReset();
});

test('book update accepts read-only fields but parameterizes their values', async () => {
  const book = { id: 9, title: 'Updated' };
  query.mockResolvedValue({ rows: [book] });

  const result = await queries.updateBook('1', { id: 9, title: 'Updated' });

  expect(result).toEqual(book);
  expect(query).toHaveBeenCalledWith(
    'UPDATE books SET id = $1, title = $2 WHERE id = $3 RETURNING *',
    [9, 'Updated', '1'],
  );
});

test('empty book update does not execute a query', async () => {
  await expect(queries.updateBook('1', {})).resolves.toBeUndefined();
  expect(query).not.toHaveBeenCalled();
});

test('loan creation associates the supplied book and member', async () => {
  const loan = { id: 3, book_id: 1, member_id: 2 };
  query.mockResolvedValue({ rows: [loan] });

  await expect(queries.borrowBook('1', '2')).resolves.toEqual(loan);
  expect(query).toHaveBeenCalledWith(
    'INSERT INTO loans (book_id, member_id) VALUES ($1, $2) RETURNING *',
    ['1', '2'],
  );
});

test('returning a loan again is not rejected', async () => {
  const loan = { id: 3, returned_date: new Date() };
  query.mockResolvedValue({ rows: [loan] });

  await expect(queries.returnBook('3')).resolves.toEqual(loan);
  expect(query).toHaveBeenCalledWith(
    'UPDATE loans SET returned_date = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
    ['3'],
  );
});
