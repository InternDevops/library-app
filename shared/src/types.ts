export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  genre: string;
  publishedYear: number;
  totalCopies: number;
  availableCopies: number;
  coverColor: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  memberSince: string;
  activeBorrows: number;
}

export interface BorrowRecord {
  id: string;
  bookId: string;
  memberId: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  status: 'active' | 'returned' | 'overdue';
}

export interface BorrowWithDetails extends BorrowRecord {
  book: Pick<Book, 'id' | 'title' | 'author'>;
  member: Pick<Member, 'id' | 'name' | 'email'>;
}

export interface CreateBookDto {
  title: string;
  author: string;
  isbn: string;
  genre: string;
  publishedYear: number;
  totalCopies: number;
  coverColor?: string;
}

export interface CreateMemberDto {
  name: string;
  email: string;
}

export interface BorrowBookDto {
  bookId: string;
  memberId: string;
}

export interface ApiError {
  error: string;
}
