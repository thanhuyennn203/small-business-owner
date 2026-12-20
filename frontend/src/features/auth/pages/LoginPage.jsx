import { Alert, Button, Checkbox, Form, Input } from 'antd';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import {
  MAX_EMAIL_LENGTH,
  loginEmailValidationRules,
  loginPasswordValidationRules,
} from '../../../utils/validators';
import { AuthLayout } from '../components/AuthLayout';
import { useLogin } from '../hooks/useLogin';
import styles from './LoginPage.module.css';

export function LoginPage() {
  const [form] = Form.useForm();
  const { state } = useLocation();
  const { isSubmitting, submitError, clearSubmitError, handleLogin } = useLogin(form);
  const prefilledEmail = typeof state?.registeredEmail === 'string' ? state.registeredEmail : '';

  return (
    <AuthLayout>
      <div className={styles.heading}>
        <h1 className={styles.title}>Welcome back</h1>
        <p className={styles.subtitle}>Sign in to manage your shop&apos;s inventory.</p>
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
        requiredMark={false}
        initialValues={{
          email: prefilledEmail,
          remember: true,
        }}
        onFinish={handleLogin}
        onValuesChange={clearSubmitError}
        className={styles.form}
        validateTrigger={['onBlur', 'onSubmit']}
      >
        <Form.Item label="Email" name="email" rules={loginEmailValidationRules}>
          <Input
            className={styles.input}
            type="email"
            placeholder="e.g. linh.tran@bobacoffee.vn"
            autoComplete="email"
            maxLength={MAX_EMAIL_LENGTH}
            disabled={isSubmitting}
          />
        </Form.Item>

        <Form.Item label="Password" name="password" rules={loginPasswordValidationRules}>
          <Input.Password
            className={styles.input}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={isSubmitting}
          />
        </Form.Item>

        <Form.Item name="remember" valuePropName="checked" className={styles.rememberItem}>
          <Checkbox className={styles.rememberCheckbox} disabled={isSubmitting}>
            Remember me
          </Checkbox>
        </Form.Item>

        <Button
          type="primary"
          htmlType="submit"
          block
          loading={isSubmitting}
          className={styles.submitButton}
        >
          Login
        </Button>
      </Form>

      <div className={styles.footer}>
        <span>New here?</span>
        <Link to={ROUTES.REGISTER} className={styles.footerLink}>
          Create an account
        </Link>
      </div>
    </AuthLayout>
  );
}
