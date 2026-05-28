import { Router, Request, Response, NextFunction } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { members, borrows, books } from '../data/seed';
import { AppError } from '../middleware/errorHandler';
import { validate, CreateMemberSchema } from '../validation/schemas';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.json(Array.from(members.values()));
});

router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  const member = members.get(req.params.id);
  if (!member) return next(new AppError(404, 'Member not found'));
  res.json(member);
});

router.post('/', validate(CreateMemberSchema), (req: Request, res: Response, next: NextFunction) => {
  // zod already normalized the incoming email via trim() + toLowerCase().
  // Normalize the STORED side at comparison time too — defends against any
  // future non-zod writer (admin scripts, fixtures, manual seeds) producing
  // mixed-case or padded emails that would otherwise slip past dedupe.
  const dto = req.body as z.infer<typeof CreateMemberSchema>;
  const exists = Array.from(members.values()).some(
    m => m.email.trim().toLowerCase() === dto.email
  );
  if (exists) return next(new AppError(409, 'Email already registered'));
  const member = {
    id: uuid(),
    name: dto.name,
    email: dto.email,
    memberSince: new Date().toISOString().split('T')[0],
    activeBorrows: 0,
  };
  members.set(member.id, member);
  res.status(201).json(member);
});

router.get('/:id/borrows', (req: Request, res: Response, next: NextFunction) => {
  const member = members.get(req.params.id);
  if (!member) return next(new AppError(404, 'Member not found'));
  const result = Array.from(borrows.values())
    .filter(br => br.memberId === req.params.id)
    .map(br => {
      const book = books.get(br.bookId);
      return {
        ...br,
        book: book ? { id: book.id, title: book.title, author: book.author } : { id: br.bookId, title: 'Unknown', author: '' },
        member: { id: member.id, name: member.name, email: member.email },
      };
    });
  res.json(result);
});

export default router;
