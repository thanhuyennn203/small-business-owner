import { Alert, Button, Form, Input } from 'antd';
import {
  createConfirmNewPasswordRules,
  createNewPasswordValidationRules,
  currentPasswordValidationRules,
  validateChangePasswordValues,
} from '../../../utils/profileHelpers';
import { useChangePassword } from '../hooks/useChangePassword';
import styles from '../pages/ProfilePage.module.css';

function renderRequiredMark(label, { required }) {
  return (
    <>
      {label}
      {required && (
        <span className={styles.requiredMark} aria-hidden="true">
          *
        </span>
      )}
    </>
  );
}

const newPasswordRules = createNewPasswordValidationRules('currentPassword');
const confirmNewPasswordRules = createConfirmNewPasswordRules('newPassword');

export function ChangePasswordCard() {
  const [form] = Form.useForm();
  const { isUpdating, submitError, clearSubmitError, handleChangePassword } = useChangePassword();

  const watchedCurrent = Form.useWatch('currentPassword', form) ?? '';
  const watchedNew = Form.useWatch('newPassword', form) ?? '';
  const watchedConfirm = Form.useWatch('confirmNewPassword', form) ?? '';

  const validationErrors = validateChangePasswordValues({
    currentPassword: watchedCurrent,
    newPassword: watchedNew,
    confirmNewPassword: watchedConfirm,
  });
  const isFormValid = Object.keys(validationErrors).length === 0;
  const isSubmitDisabled = !isFormValid || isUpdating;

  const handleFinish = async (values) => {
    await handleChangePassword(values, form);
  };

  return (
    <section className={styles.card} aria-labelledby="profile-change-password-heading">
      <div className={styles.cardBody}>
        <div className={styles.leftColumn}>
          <h2 id="profile-change-password-heading" className={styles.cardTitle}>
            Change password
          </h2>
          <p className={styles.cardHelper}>
            At least 8 characters, different from your current password.
          </p>
        </div>

        <div className={`${styles.rightColumn} ${styles.passwordRightColumn}`}>
          {submitError && (
            <Alert
              type="error"
              showIcon
              title={submitError}
              className={styles.errorAlert}
              role="alert"
            />
          )}

          <Form
            form={form}
            layout="horizontal"
            labelAlign="start"
            colon={false}
            requiredMark={renderRequiredMark}
            onFinish={handleFinish}
            onValuesChange={clearSubmitError}
            className={styles.form}
            validateTrigger={['onBlur', 'onSubmit']}
          >
            <Form.Item
              label="Current password"
              name="currentPassword"
              rules={currentPasswordValidationRules}
              required
              className={styles.formItem}
            >
              <Input.Password
                className={styles.input}
                placeholder="Enter current password"
                autoComplete="current-password"
                disabled={isUpdating}
              />
            </Form.Item>

            <Form.Item
              label="New password"
              name="newPassword"
              dependencies={['currentPassword']}
              rules={newPasswordRules}
              required
              className={styles.formItem}
            >
              <Input.Password
                className={styles.input}
                placeholder="Enter new password"
                autoComplete="new-password"
                disabled={isUpdating}
              />
            </Form.Item>

            <Form.Item
              label="Confirm new password"
              name="confirmNewPassword"
              dependencies={['newPassword']}
              rules={confirmNewPasswordRules}
              required
              className={styles.formItem}
            >
              <Input.Password
                className={styles.input}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                disabled={isUpdating}
              />
            </Form.Item>

            <div className={styles.actions}>
              <Button
                type="primary"
                htmlType="submit"
                loading={isUpdating}
                disabled={isSubmitDisabled}
                className={styles.saveButton}
              >
                Update password
              </Button>
            </div>
          </Form>
        </div>
      </div>
    </section>
  );
}
