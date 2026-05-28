import { Router, Request, Response, NextFunction } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { books, borrows, members } from '../data/seed';
import { AppError } from '../middleware/errorHandler';
import { validate, CreateBookSchema, UpdateBookSchema } from '../validation/schemas';

const router = Router();
const FALLBACK_COLORS = ['#4f7942', '#2a6496', '#b03030', '#c8922a', '#8e4b8e', '#2e7d6e', '#7d6608'];
const randomColor = () => FALLBACK_COLORS[Math.floor(Math.random() * FALLBACK_COLORS.length)];

router.get('/', (req: Request, res: Response) => {
  let result = Array.from(books.values());
  if (typeof req.query.genre === 'string') {
    result = result.filter(b => b.genre.toLowerCase() === (req.query.genre as string).toLowerCase());
  }
  if (req.query.available === 'true') {
    result = result.filter(b => b.availableCopies > 0);
  }
  res.json(result);
});

router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  const book = books.get(req.params.id);
  if (!book) return next(new AppError(404, 'Book not found'));
  res.json(book);
});

router.post('/', validate(CreateBookSchema), (req: Request, res: Response) => {
  const dto = req.body as z.infer<typeof CreateBookSchema>;
  // Explicit field-by-field assignment — never spread req.body to prevent
  // mass-assignment of unintended fields (id, availableCopies, etc.)
  const book = {
    id: uuid(),
    title: dto.title,
    author: dto.author,
    isbn: dto.isbn,
    genre: dto.genre,
    publishedYear: dto.publishedYear,
    totalCopies: dto.totalCopies,
    availableCopies: dto.totalCopies,
    coverColor: dto.coverColor ?? randomColor(),
  };
  books.set(book.id, book);
  res.status(201).json(book);
});

router.put('/:id', validate(UpdateBookSchema), (req: Request, res: Response, next: NextFunction) => {
  const book = books.get(req.params.id);
  if (!book) return next(new AppError(404, 'Book not found'));
  const dto = req.body as z.infer<typeof UpdateBookSchema>;
  // Explicit whitelist — never spread req.body. totalCopies/availableCopies
  // are intentionally NOT updatable via PUT (would decouple inventory from ledger).
  const updated = {
    ...book,
    ...(dto.title         !== undefined && { title:         dto.title }),
    ...(dto.author        !== undefined && { author:        dto.author }),
    ...(dto.isbn          !== undefined && { isbn:          dto.isbn }),
    ...(dto.genre         !== undefined && { genre:         dto.genre }),
    ...(dto.publishedYear !== undefined && { publishedYear: dto.publishedYear }),
    ...(dto.coverColor    !== undefined && { coverColor:    dto.coverColor }),
  };
  books.set(book.id, updated);
  res.json(updated);
});

router.delete('/:id', (req: Request, res: Response, next: NextFunction) => {
  const book = books.get(req.params.id);
  if (!book) return next(new AppError(404, 'Book not found'));
  const hasActive = Array.from(borrows.values()).some(
    br => br.bookId === req.params.id && br.status !== 'returned'
  );
  if (hasActive) return next(new AppError(409, 'Cannot delete a book with active borrows'));
  books.delete(req.params.id);
  res.status(204).send();
});

router.get('/:id/borrows', (req: Request, res: Response, next: NextFunction) => {
  const book = books.get(req.params.id);
  if (!book) return next(new AppError(404, 'Book not found'));
  const result = Array.from(borrows.values())
    .filter(br => br.bookId === req.params.id)
    .map(br => {
      const m = members.get(br.memberId);
      return {
        ...br,
        book: { id: book.id, title: book.title, author: book.author },
        member: m
          ? { id: m.id, name: m.name, email: m.email }
          : { id: br.memberId, name: 'Unknown', email: '' },
      };
    });
  res.json(result);
});

export default router;
