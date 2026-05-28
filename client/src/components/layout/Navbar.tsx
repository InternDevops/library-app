import { NavLink } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';

  return (
    <nav className={styles.nav}>
      <span className={styles.brand}>LibraryApp</span>
      <div className={styles.links}>
        <NavLink to="/books"   className={({ isActive }) => isActive ? styles.active : ''}>Books</NavLink>
        <NavLink to="/members" className={({ isActive }) => isActive ? styles.active : ''}>Members</NavLink>
        <NavLink to="/borrows" className={({ isActive }) => isActive ? styles.active : ''}>Borrows</NavLink>
      </div>

      <div className={styles.themeToggle}>
        <span className={styles.themeLabel}>{isDark ? 'Dark' : 'Light'}</span>
        <label className={styles.switch} aria-label="Toggle dark mode">
          <input type="checkbox" checked={isDark} onChange={toggle} />
          <span className={styles.slider}>
            <span className={`${styles.icon} ${styles.iconSun}`}>☀️</span>
            <span className={`${styles.icon} ${styles.iconMoon}`}>🌙</span>
          </span>
        </label>
      </div>
    </nav>
  );
}
