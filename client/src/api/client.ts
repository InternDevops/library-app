import type {
  Book, Member, BorrowWithDetails, BorrowRecord,
  CreateBookDto, CreateMemberDto, BorrowBookDto,
} from '../../../shared/src/types';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const booksApi = {
  getAll: (filters?: { genre?: string; available?: boolean }) => {
    const params = new URLSearchParams();
    if (filters?.genre) params.set('genre', filters.genre);
    if (filters?.available) params.set('available', 'true');
    const qs = params.toString();
    return request<Book[]>(`/books${qs ? `?${qs}` : ''}`);
  },
  getById:  (id: string) => request<Book>(`/books/${id}`),
  create:   (dto: CreateBookDto) => request<Book>('/books', { method: 'POST', body: JSON.stringify(dto) }),
  update:   (id: string, dto: Partial<CreateBookDto>) => request<Book>(`/books/${id}`, { method: 'PUT', body: JSON.stringify(dto) }),
  delete:   (id: string) => request<void>(`/books/${id}`, { method: 'DELETE' }),
  getBorrows: (id: string) => request<BorrowWithDetails[]>(`/books/${id}/borrows`),
};

export const membersApi = {
  getAll:    () => request<Member[]>('/members'),
  getById:   (id: string) => request<Member>(`/members/${id}`),
  create:    (dto: CreateMemberDto) => request<Member>('/members', { method: 'POST', body: JSON.stringify(dto) }),
  getBorrows: (id: string) => request<BorrowWithDetails[]>(`/members/${id}/borrows`),
};

export const borrowsApi = {
  getAll:  (status?: string) => request<BorrowWithDetails[]>(`/borrows${status ? `?status=${status}` : ''}`),
  borrow:  (dto: BorrowBookDto) => request<BorrowRecord>('/borrows', { method: 'POST', body: JSON.stringify(dto) }),
  return:  (id: string) => request<BorrowRecord>(`/borrows/${id}/return`, { method: 'PATCH' }),
};
