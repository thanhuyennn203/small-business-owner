import { Alert, Button, Form, Input } from 'antd';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import {
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  createConfirmPasswordRules,
  emailValidationRules,
  nameValidationRules,
  passwordValidationRules,
} from '../../../utils/validators';
import { AuthLayout } from '../components/AuthLayout';
import { useRegister } from '../hooks/useRegister';
import styles from './RegisterPage.module.css';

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

export function RegisterPage() {
  const [form] = Form.useForm();
  const { isSubmitting, submitError, clearSubmitError, handleRegister } = useRegister(form);

  return (
    <AuthLayout>
      <div className={styles.heading}>
        <h1 className={styles.title}>Create your account</h1>
        <p className={styles.subtitle}>Set up inventory tracking for your shop in a minute.</p>
      </div>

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
        layout="vertical"
        requiredMark={renderRequiredMark}
        onFinish={handleRegister}
        onValuesChange={clearSubmitError}
        className={styles.form}
        validateTrigger={['onBlur', 'onSubmit']}
      >
        <Form.Item label="Full name" name="name" rules={nameValidationRules} required>
          <Input
            className={styles.input}
            placeholder="e.g. Linh Tran"
            autoComplete="name"
            maxLength={MAX_NAME_LENGTH}
            disabled={isSubmitting}
          />
        </Form.Item>

        <Form.Item label="Email" name="email" rules={emailValidationRules} required>
          <Input
            className={styles.input}
            type="email"
            placeholder="name@bobacoffee.vn"
            autoComplete="email"
            maxLength={MAX_EMAIL_LENGTH}
            disabled={isSubmitting}
          />
        </Form.Item>

        <div className={styles.passwordGrid}>
          <Form.Item label="Password" name="password" rules={passwordValidationRules} required>
            <Input.Password
              className={styles.input}
              placeholder="Enter password"
              autoComplete="new-password"
              aria-describedby="register-password-hint"
              disabled={isSubmitting}
            />
          </Form.Item>

          <Form.Item
            label="Confirm password"
            name="confirmPassword"
            dependencies={['password']}
            rules={createConfirmPasswordRules('password')}
            required
          >
            <Input.Password
              className={styles.input}
              placeholder="Confirm password"
              autoComplete="new-password"
              disabled={isSubmitting}
            />
          </Form.Item>
        </div>

        <p id="register-password-hint" className={styles.passwordHint}>
          At least 8 characters.
        </p>

        <Button
          type="primary"
          htmlType="submit"
          block
          loading={isSubmitting}
          className={styles.submitButton}
        >
          Create account
        </Button>
      </Form>

      <div className={styles.footer}>
        <span>Already have an account?</span>
        <Link to={ROUTES.LOGIN} className={styles.footerLink}>
          Log in
        </Link>
      </div>
    </AuthLayout>
  );
}
