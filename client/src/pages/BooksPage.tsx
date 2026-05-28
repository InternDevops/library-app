import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { booksApi } from '../api/client';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import type { Book, CreateBookDto } from '../../../shared/src/types';
import { safeColor } from '../utils/safeColor';
import styles from './BooksPage.module.css';

const GENRES = ['Fiction', 'Sci-Fi', 'History', 'Technology', 'Fantasy', 'Science', 'Psychology'];

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [genreFilter, setGenreFilter] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    try {
      const data = await booksApi.getAll({ genre: genreFilter || undefined, available: availableOnly || undefined });
      setBooks(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { setLoading(true); load(); }, [genreFilter, availableOnly]);

  const handleAdd = async (dto: CreateBookDto) => {
    await booksApi.create(dto);
    setShowAdd(false);
    load();
  };

  return (
    <div>
      <div className={styles.header}>
        <h1>Books</h1>
        <button className={styles.addBtn} onClick={() => setShowAdd(true)}>+ Add Book</button>
      </div>

      <div className={styles.filters}>
        <select value={genreFilter} onChange={e => setGenreFilter(e.target.value)}>
          <option value="">All genres</option>
          {GENRES.map(g => <option key={g}>{g}</option>)}
        </select>
        <label className={styles.toggle}>
          <input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)} />
          Available only
        </label>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {loading ? <p className={styles.loading}>Loading…</p> : books.length === 0 ? (
        <EmptyState message="No books found" subtext="Try adjusting your filters or add a new book." />
      ) : (
        <div className={styles.grid}>
          {books.map(book => (
            <div key={book.id} className={styles.card} onClick={() => navigate(`/books/${book.id}`)}>
              <div className={styles.cover} style={{ background: safeColor(book.coverColor) }} />
              <div className={styles.info}>
                <p className={styles.title}>{book.title}</p>
                <p className={styles.author}>{book.author}</p>
                <p className={styles.meta}>{book.genre} · {book.publishedYear}</p>
                <div className={styles.availability}>
                  {book.availableCopies > 0
                    ? <Badge variant="available" label={`Available (${book.availableCopies}/${book.totalCopies})`} />
                    : <Badge variant="borrowed" label="All borrowed" />}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add New Book">
        <BookForm onSubmit={handleAdd} onCancel={() => setShowAdd(false)} />
      </Modal>
    </div>
  );
}

function BookForm({ onSubmit, onCancel }: { onSubmit: (dto: CreateBookDto) => Promise<void>; onCancel: () => void }) {
  const [form, setForm] = useState<CreateBookDto>({ title: '', author: '', isbn: '', genre: GENRES[0], publishedYear: 2024, totalCopies: 1 });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (field: keyof CreateBookDto, value: string | number) =>
    setForm(f => ({ ...f, [field]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      await onSubmit(form);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Failed to add book');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <div className={styles.formGrid}>
        <label>Title<input required value={form.title} onChange={e => set('title', e.target.value)} /></label>
        <label>Author<input required value={form.author} onChange={e => set('author', e.target.value)} /></label>
        <label>ISBN<input required value={form.isbn} onChange={e => set('isbn', e.target.value)} /></label>
        <label>Genre
          <select value={form.genre} onChange={e => set('genre', e.target.value)}>
            {GENRES.map(g => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label>Published Year
          <input type="number" required min={1000} max={2099} value={form.publishedYear}
            onChange={e => set('publishedYear', parseInt(e.target.value))} />
        </label>
        <label>Total Copies
          <input type="number" required min={1} max={99} value={form.totalCopies}
            onChange={e => set('totalCopies', parseInt(e.target.value))} />
        </label>
      </div>
      {err && <p className={styles.error}>{err}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.cancelBtn} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.addBtn} disabled={saving}>{saving ? 'Saving…' : 'Add Book'}</button>
      </div>
    </form>
  );
}
