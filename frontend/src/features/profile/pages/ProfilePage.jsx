import { Card, Tag } from 'antd';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { ChangePasswordCard } from '../components/ChangePasswordCard';
import { PersonalInfoCard } from '../components/PersonalInfoCard';
import { useProfile } from '../hooks/useProfile';
import styles from './ProfilePage.module.css';

const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true';

export function ProfilePage() {
  const {
    profile,
    isLoading,
    error,
    isSaving,
    submitError,
    clearSubmitError,
    refetch,
    saveProfile,
  } = useProfile();

  const renderContent = () => {
    if (isLoading && !profile) {
      return <PageLoader />;
    }

    if (error && !profile) {
      return (
        <Card className={styles.stateCard}>
          <ErrorState title="Failed to load profile" error={error} onRetry={refetch} />
        </Card>
      );
    }

    if (!profile) {
      return <PageLoader />;
    }

    return (
      <div className={styles.cardsStack}>
        <PersonalInfoCard
          profile={profile}
          isSaving={isSaving}
          submitError={submitError}
          onClearSubmitError={clearSubmitError}
          onSave={saveProfile}
        />
        <ChangePasswordCard />
      </div>
    );
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headingBlock}>
          <h1 className={styles.title}>Profile Settings</h1>
          <p className={styles.subtitle}>Manage your personal information and password.</p>
        </div>

        {IS_MOCK_MODE && <Tag color="gold">Mock Mode</Tag>}
      </header>

      {renderContent()}
    </main>
  );
}
