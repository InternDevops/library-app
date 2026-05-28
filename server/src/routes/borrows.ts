import { Router, Request, Response, NextFunction } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { books, members, borrows } from '../data/seed';
import { AppError } from '../middleware/errorHandler';
import { BorrowRecord } from '../../../shared/src/types';
import { validate, BorrowBookSchema } from '../validation/schemas';

const router = Router();

function computeStatus(br: BorrowRecord): BorrowRecord['status'] {
  if (br.returnedAt) return 'returned';
  return new Date(br.dueDate) < new Date() ? 'overdue' : 'active';
}

function withDetails(br: BorrowRecord) {
  const book = books.get(br.bookId);
  const member = members.get(br.memberId);
  return {
    ...br,
    status: computeStatus(br),
    book: book ? { id: book.id, title: book.title, author: book.author } : { id: br.bookId, title: 'Unknown', author: '' },
    member: member ? { id: member.id, name: member.name, email: member.email } : { id: br.memberId, name: 'Unknown', email: '' },
  };
}

router.get('/', (req: Request, res: Response) => {
  let result = Array.from(borrows.values()).map(withDetails);
  if (typeof req.query.status === 'string') {
    result = result.filter(br => br.status === req.query.status);
  }
  res.json(result);
});

router.post('/', validate(BorrowBookSchema), (req: Request, res: Response, next: NextFunction) => {
  const { bookId, memberId } = req.body as z.infer<typeof BorrowBookSchema>;

  const book = books.get(bookId);
  if (!book) return next(new AppError(404, 'Book not found'));

  const member = members.get(memberId);
  if (!member) return next(new AppError(404, 'Member not found'));

  if (book.availableCopies === 0) return next(new AppError(409, 'No copies available'));

  const alreadyBorrowed = Array.from(borrows.values()).some(
    br => br.bookId === bookId && br.memberId === memberId && !br.returnedAt
  );
  if (alreadyBorrowed) return next(new AppError(409, 'Member already has an active borrow for this book'));

  const borrowedAt = new Date().toISOString();
  const dueDate = new Date(Date.now() + 14 * 86400000).toISOString();
  const record: BorrowRecord = {
    id: uuid(),
    bookId,
    memberId,
    borrowedAt,
    dueDate,
    returnedAt: null,
    status: 'active',
  };

  borrows.set(record.id, record);
  books.set(bookId, { ...book, availableCopies: book.availableCopies - 1 });
  members.set(memberId, { ...member, activeBorrows: member.activeBorrows + 1 });

  res.status(201).json(record);
});

router.patch('/:id/return', (req: Request, res: Response, next: NextFunction) => {
  const borrow = borrows.get(req.params.id);
  if (!borrow) return next(new AppError(404, 'Borrow record not found'));
  if (borrow.returnedAt) return next(new AppError(409, 'Book already returned'));

  const book = books.get(borrow.bookId);
  const member = members.get(borrow.memberId);

  const updated: BorrowRecord = { ...borrow, returnedAt: new Date().toISOString(), status: 'returned' };
  borrows.set(borrow.id, updated);

  if (book) books.set(book.id, { ...book, availableCopies: book.availableCopies + 1 });
  if (member) members.set(member.id, { ...member, activeBorrows: Math.max(0, member.activeBorrows - 1) });

  res.json(updated);
});

export default router;
