import { App } from 'antd';
import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../hooks/useAuth';
import { login } from '../../../services/authService';

const ALLOWED_FORM_FIELDS = new Set(['email', 'password']);

export function useLogin(form) {
  const { message } = App.useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const { loginSession } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const clearSubmitError = useCallback(() => {
    setSubmitError(null);
  }, []);

  const handleLogin = useCallback(
    async (values) => {
      setIsSubmitting(true);
      setSubmitError(null);

      try {
        const result = await login({
          email: values.email,
          password: values.password,
        });

        const token = result?.data?.token;
        const user = result?.data?.user ?? null;

        if (!token) {
          throw new Error('Authentication token is missing from server response.');
        }

        loginSession({
          token,
          user,
          remember: Boolean(values.remember),
        });

        message.success(result.message || 'Login successful');

        const fromPath = location.state?.from;
        const destination =
          typeof fromPath === 'string' && fromPath.startsWith('/') ? fromPath : ROUTES.DASHBOARD;

        navigate(destination, { replace: true });
      } catch (err) {
        const fieldErrors = Array.isArray(err?.errors)
          ? err.errors.filter((item) => item?.field && ALLOWED_FORM_FIELDS.has(item.field))
          : [];

        if (fieldErrors.length > 0) {
          form.setFields(
            fieldErrors.map((item) => ({
              name: item.field,
              errors: [item.message],
            }))
          );
        } else {
          setSubmitError(err?.message || 'Unable to sign in. Please try again.');
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [form, location.state, loginSession, message, navigate]
  );

  return {
    isSubmitting,
    submitError,
    clearSubmitError,
    handleLogin,
  };
}
