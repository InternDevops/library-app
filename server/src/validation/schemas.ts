import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../middleware/errorHandler';

const GENRES = ['Fiction', 'Sci-Fi', 'History', 'Technology', 'Fantasy', 'Science', 'Psychology'] as const;

// ISBN: starts with a digit, allows digits/hyphens/spaces in the middle,
// ends with a digit or 'x'/'X' (legal ISBN-10 check digit). Prevents
// pure-dashes / pure-X strings from passing as ISBNs.
const ISBN_REGEX = /^\d[\d\-\s]{8,15}[\dxX]$/;

// ─── Schemas ────────────────────────────────────────────────────────────

export const CreateBookSchema = z.object({
  title:         z.string().trim().min(1).max(200),
  author:        z.string().trim().min(1).max(200),
  isbn:          z.string().trim().regex(ISBN_REGEX, 'Invalid ISBN format'),
  genre:         z.enum(GENRES),
  publishedYear: z.number().int().min(1000).max(2100),
  totalCopies:   z.number().int().min(1).max(999),
  coverColor:    z.string().regex(/^#[0-9a-fA-F]{6}$/, 'coverColor must be a 6-digit hex').optional(),
}).strict();   // strict on create — typos and unknown keys should fail loudly

// PUT clients commonly round-trip the entire object back (GET → edit → PUT),
// which means server-managed fields (id, availableCopies, totalCopies) show
// up in the body. Use the default `.strip()` mode here so those keys are
// silently dropped instead of 400-rejecting valid edits. Mass assignment is
// still blocked because routes/books.ts assembles the updated record from
// an explicit whitelist; the schema never gets to write totalCopies.
export const UpdateBookSchema = z.object({
  title:         z.string().trim().min(1).max(200).optional(),
  author:        z.string().trim().min(1).max(200).optional(),
  isbn:          z.string().trim().regex(ISBN_REGEX).optional(),
  genre:         z.enum(GENRES).optional(),
  publishedYear: z.number().int().min(1000).max(2100).optional(),
  coverColor:    z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
}); // intentionally NOT .strict()

export const CreateMemberSchema = z.object({
  name:  z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
}).strict();

export const BorrowBookSchema = z.object({
  bookId:   z.string().min(1).max(64),
  memberId: z.string().min(1).max(64),
}).strict();

// ─── Middleware ─────────────────────────────────────────────────────────

export function validate<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      // Log full details server-side for debugging.
      console.warn('Validation failed', { path: req.path, issues: result.error.issues });
      // Return only the offending field names to the client — keeps the response
      // helpful for legitimate callers without disclosing internal bounds /
      // strict-mode whitelists / exact validation messages.
      const fields = [...new Set(result.error.issues.map(i => i.path.join('.') || 'body'))];
      return next(new AppError(400, `Invalid request body (fields: ${fields.join(', ')})`));
    }
    req.body = result.data;
    next();
  };
}
