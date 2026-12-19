import { App } from 'antd';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../hooks/useAuth';
import { register } from '../../../services/authService';

const ALLOWED_FORM_FIELDS = new Set(['name', 'email', 'password']);

export function useRegister(form) {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const clearSubmitError = useCallback(() => {
    setSubmitError(null);
  }, []);

  const handleRegister = useCallback(
    async (values) => {
      setIsSubmitting(true);
      setSubmitError(null);

      try {
        const result = await register({
          name: values.name,
          email: values.email,
          password: values.password,
        });

        logout();
        message.success(result.message || 'Registered successfully. Please log in.');
        navigate(ROUTES.LOGIN, {
          replace: true,
          state: { registeredEmail: values.email.trim().toLowerCase() },
        });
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
          setSubmitError(err?.message || 'Unable to create your account. Please try again.');
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [form, logout, message, navigate]
  );

  return {
    isSubmitting,
    submitError,
    clearSubmitError,
    handleRegister,
  };
}
