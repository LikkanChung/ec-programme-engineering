import { NextFunction, Request, RequestHandler, Response, Router } from 'express';
import * as books from '../services/bookService';
import * as loans from '../services/loanService';
import { BookFields } from '../db/queries';

const router = Router();

function asyncRoute(handler: (req: Request, res: Response) => Promise<void>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    void handler(req, res).catch(next);
  };
}

router.get('/getAllBooks', asyncRoute(async (_req, res) => {
  res.json(await books.listBooks());
}));

router.post('/searchBooks', asyncRoute(async (req, res) => {
  const body: { query?: unknown } = req.body;
  res.json(await books.searchBooks(body.query));
}));

router.post('/addBook', asyncRoute(async (req, res) => {
  const body: BookFields = req.body;
  res.json(await books.addBook(body));
}));

router.post('/updateBook', asyncRoute(async (req, res) => {
  const body: BookFields = req.body;
  const book = await books.updateBook(req.query.id, body);
  if (!book) {
    console.error('Book update failed: book not found or no fields supplied');
    res.json({ error: 'Book not found or no fields supplied' });
    return;
  }
  res.json(book);
}));

router.get('/deleteBook', asyncRoute(async (req, res) => {
  const book = await books.deleteBook(req.query.id);
  if (!book) {
    console.error('Book deletion failed: book not found');
    res.json({ status: 'fail', msg: 'Book not found' });
    return;
  }
  res.send('Book deleted');
}));

router.get('/getAllLoans', asyncRoute(async (_req, res) => {
  res.json(await loans.listLoans());
}));

router.get('/borrowBook', asyncRoute(async (req, res) => {
  res.json(await loans.borrowBook(req.query.bookId, req.query.memberId));
}));

router.post('/returnBook', asyncRoute(async (req, res) => {
  const body: { id?: unknown } = req.body;
  const loan = await loans.returnBook(body.id);
  if (!loan) {
    console.error('Book return failed: loan not found');
    res.json({ status: 'fail', msg: 'Loan not found' });
    return;
  }
  res.json(loan);
}));

export default router;
