import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import '../../../styles/NotFoundPage.css';
function MissingCoffeeIllustration() {
  return (
    <svg
      className="not-found__illustration"
      viewBox="0 0 128 128"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse className="not-found__cup-shadow" cx="64" cy="113" rx="55" ry="6" />
      <path className="not-found__steam" d="M47 29c0-7-7-8-7-15" />
      <path className="not-found__steam" d="M65 26c0-7-7-8-7-15" />
      <path className="not-found__steam" d="M83 29c0-7-7-8-7-15" />
      <path
        className="not-found__cup-handle"
        d="M91 51h8a14 14 0 0 1 0 28h-9"
      />
      <path
        className="not-found__cup"
        d="M22 44h73v31a35 35 0 0 1-35 35h-3a35 35 0 0 1-35-35V44Z"
      />
      <text className="not-found__question" x="59" y="82" textAnchor="middle">
        ?
      </text>
    </svg>
  );
}

export function NotFoundPage() {
  return (
    <main className="not-found">
      <section className="not-found__panel" aria-labelledby="not-found-title">
        <div className="not-found__content">
          <MissingCoffeeIllustration />
          <h1 className="not-found__code" id="not-found-title">
            404
          </h1>
          <h2 className="not-found__headline">This page ran out of stock</h2>
          <p className="not-found__description">
            The page you are looking for does not exist or has been moved.
          </p>
          <nav className="not-found__actions" aria-label="Helpful links">
            <Link className="not-found__button not-found__button--primary" to={ROUTES.DASHBOARD}>
              Back to Dashboard
            </Link>
          </nav>
        </div>
      </section>
    </main>
  );
}
