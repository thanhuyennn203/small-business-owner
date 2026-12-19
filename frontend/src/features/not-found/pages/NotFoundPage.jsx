import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import styles from './NotFoundPage.module.css';

function MissingCoffeeIllustration() {
  return (
    <svg
      className={styles.illustration}
      viewBox="0 0 128 128"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse className={styles.cupShadow} cx="64" cy="113" rx="55" ry="6" />
      <path className={styles.steam} d="M47 29c0-7-7-8-7-15" />
      <path className={styles.steam} d="M65 26c0-7-7-8-7-15" />
      <path className={styles.steam} d="M83 29c0-7-7-8-7-15" />
      <path
        className={styles.cupHandle}
        d="M91 51h8a14 14 0 0 1 0 28h-9"
      />
      <path
        className={styles.cup}
        d="M22 44h73v31a35 35 0 0 1-35 35h-3a35 35 0 0 1-35-35V44Z"
      />
      <text className={styles.question} x="59" y="82" textAnchor="middle">
        ?
      </text>
    </svg>
  );
}

export function NotFoundPage() {
  return (
    <main className={styles.notFound}>
      <section className={styles.panel} aria-labelledby="not-found-title">
        <div className={styles.content}>
          <MissingCoffeeIllustration />
          <h1 className={styles.code} id="not-found-title">
            404
          </h1>
          <h2 className={styles.headline}>This page ran out of stock</h2>
          <p className={styles.description}>
            The page you are looking for does not exist or has been moved.
          </p>
          <nav className={styles.actions} aria-label="Helpful links">
            <Link className={`${styles.button} ${styles.buttonPrimary}`} to={ROUTES.DASHBOARD}>
              Back to Dashboard
            </Link>
          </nav>
        </div>
      </section>
    </main>
  );
}
