import { CoffeeOutlined } from '@ant-design/icons';
import styles from './AuthLayout.module.css';

export function AuthLayout({ children }) {
  return (
    <div className={styles.authShell}>
      <aside className={styles.brandPanel} aria-label="Boba Tea and Coffee overview">
        <div className={styles.brandHeader}>
          <div className={styles.brandLogo} aria-hidden="true">
            <CoffeeOutlined />
          </div>
          <span className={styles.brandName}>Boba Tea&amp;Coffee</span>
        </div>

        <div className={styles.brandCopy}>
          <h2 className={styles.brandHeadline}>
            Know what&apos;s in your stockroom before the morning rush.
          </h2>
          <p className={styles.brandSubtitle}>
            Track ingredients, record every stock IN and OUT, and get restock alerts before you run
            out.
          </p>
        </div>

        <div className={styles.brandSpacer} aria-hidden="true" />
      </aside>

      <main className={styles.formSection}>
        <section className={styles.formCard}>{children}</section>
      </main>
    </div>
  );
}
