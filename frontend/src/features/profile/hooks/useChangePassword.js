import { App } from 'antd';
import { useCallback, useState } from 'react';
import { changePassword } from '../../../services/authService';

const API_FIELD_TO_FORM_FIELD = {
  current_password: 'currentPassword',
  new_password: 'newPassword',
};

export function useChangePassword() {
  const { message } = App.useApp();
  const [isUpdating, setIsUpdating] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const clearSubmitError = useCallback(() => {
    setSubmitError(null);
  }, []);

  const handleChangePassword = useCallback(
    async (values, form) => {
      setIsUpdating(true);
      setSubmitError(null);

      try {
        const result = await changePassword({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        });

        form?.resetFields();
        message.success(result.message || 'Password changed successfully');
        return true;
      } catch (err) {
        const fieldErrors = Array.isArray(err?.errors)
          ? err.errors
              .map((item) => ({
                name: API_FIELD_TO_FORM_FIELD[item?.field],
                message: item?.message,
              }))
              .filter((item) => item.name && item.message)
          : [];

        if (fieldErrors.length > 0 && form) {
          form.setFields(
            fieldErrors.map((item) => ({
              name: item.name,
              errors: [item.message],
            }))
          );
        } else {
          setSubmitError(err?.message || 'Unable to change password. Please try again.');
        }

        return false;
      } finally {
        setIsUpdating(false);
      }
    },
    [message]
  );

  return {
    isUpdating,
    submitError,
    clearSubmitError,
    handleChangePassword,
  };
}
