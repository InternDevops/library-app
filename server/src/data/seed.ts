import { Book, Member, BorrowRecord } from '../../../shared/src/types';

export const books = new Map<string, Book>([
  ['b1',  { id: 'b1',  title: 'The Great Gatsby',        author: 'F. Scott Fitzgerald',       isbn: '978-0743273565', genre: 'Fiction',     publishedYear: 1925, totalCopies: 3, availableCopies: 2, coverColor: '#4f7942' }],
  ['b2',  { id: 'b2',  title: 'Dune',                    author: 'Frank Herbert',              isbn: '978-0441013593', genre: 'Sci-Fi',      publishedYear: 1965, totalCopies: 2, availableCopies: 1, coverColor: '#c8922a' }],
  ['b3',  { id: 'b3',  title: 'Sapiens',                 author: 'Yuval Noah Harari',          isbn: '978-0062316097', genre: 'History',     publishedYear: 2011, totalCopies: 4, availableCopies: 4, coverColor: '#2a6496' }],
  ['b4',  { id: 'b4',  title: 'Clean Code',              author: 'Robert C. Martin',           isbn: '978-0132350884', genre: 'Technology',  publishedYear: 2008, totalCopies: 3, availableCopies: 2, coverColor: '#8e4b8e' }],
  ['b5',  { id: 'b5',  title: '1984',                    author: 'George Orwell',              isbn: '978-0451524935', genre: 'Fiction',     publishedYear: 1949, totalCopies: 5, availableCopies: 4, coverColor: '#b03030' }],
  ['b6',  { id: 'b6',  title: 'The Pragmatic Programmer', author: 'Andrew Hunt & David Thomas', isbn: '978-0135957059', genre: 'Technology',  publishedYear: 1999, totalCopies: 2, availableCopies: 2, coverColor: '#2e7d6e' }],
  ['b7',  { id: 'b7',  title: 'Cosmos',                  author: 'Carl Sagan',                 isbn: '978-0345539434', genre: 'Science',     publishedYear: 1980, totalCopies: 2, availableCopies: 2, coverColor: '#1a5276' }],
  ['b8',  { id: 'b8',  title: 'The Hobbit',              author: 'J.R.R. Tolkien',             isbn: '978-0547928227', genre: 'Fantasy',     publishedYear: 1937, totalCopies: 3, availableCopies: 2, coverColor: '#7d6608' }],
  ['b9',  { id: 'b9',  title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman',            isbn: '978-0374533557', genre: 'Psychology',  publishedYear: 2011, totalCopies: 2, availableCopies: 2, coverColor: '#6e2f7d' }],
  ['b10', { id: 'b10', title: 'The Martian',             author: 'Andy Weir',                  isbn: '978-0553418026', genre: 'Sci-Fi',      publishedYear: 2011, totalCopies: 3, availableCopies: 3, coverColor: '#b05e0d' }],
]);

// activeBorrows counts must match the active borrow records below
export const members = new Map<string, Member>([
  ['m1', { id: 'm1', name: 'Alice Johnson', email: 'alice@example.com', memberSince: '2023-01-15', activeBorrows: 3 }],
  ['m2', { id: 'm2', name: 'Bob Smith',     email: 'bob@example.com',   memberSince: '2023-03-22', activeBorrows: 1 }],
  ['m3', { id: 'm3', name: 'Carol White',   email: 'carol@example.com', memberSince: '2023-06-10', activeBorrows: 0 }],
  ['m4', { id: 'm4', name: 'David Brown',   email: 'david@example.com', memberSince: '2022-11-05', activeBorrows: 1 }],
  ['m5', { id: 'm5', name: 'Emma Wilson',   email: 'emma@example.com',  memberSince: '2024-02-28', activeBorrows: 0 }],
]);

const now = new Date();
const daysAgo  = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000).toISOString();

// Active borrows: br1(Alice/Gatsby), br2(Alice/1984), br3(Bob/CleanCode), br4(David/Dune overdue), br8(Alice/Hobbit)
// availableCopies in books above must reflect these 5 active borrows
export const borrows = new Map<string, BorrowRecord>([
  ['br1', { id: 'br1', bookId: 'b1', memberId: 'm1', borrowedAt: daysAgo(5),  dueDate: daysAhead(9),  returnedAt: null,        status: 'active'   }],
  ['br2', { id: 'br2', bookId: 'b5', memberId: 'm1', borrowedAt: daysAgo(3),  dueDate: daysAhead(11), returnedAt: null,        status: 'active'   }],
  ['br3', { id: 'br3', bookId: 'b4', memberId: 'm2', borrowedAt: daysAgo(7),  dueDate: daysAhead(7),  returnedAt: null,        status: 'active'   }],
  ['br4', { id: 'br4', bookId: 'b2', memberId: 'm4', borrowedAt: daysAgo(20), dueDate: daysAgo(6),    returnedAt: null,        status: 'overdue'  }],
  ['br5', { id: 'br5', bookId: 'b2', memberId: 'm3', borrowedAt: daysAgo(30), dueDate: daysAgo(16),   returnedAt: daysAgo(18), status: 'returned' }],
  ['br6', { id: 'br6', bookId: 'b8', memberId: 'm5', borrowedAt: daysAgo(25), dueDate: daysAgo(11),   returnedAt: daysAgo(12), status: 'returned' }],
  ['br7', { id: 'br7', bookId: 'b5', memberId: 'm2', borrowedAt: daysAgo(60), dueDate: daysAgo(46),   returnedAt: daysAgo(44), status: 'returned' }],
  ['br8', { id: 'br8', bookId: 'b8', memberId: 'm1', borrowedAt: daysAgo(10), dueDate: daysAhead(4),  returnedAt: null,        status: 'active'   }],
]);
