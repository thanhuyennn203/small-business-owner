import { App } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { getProfile, updateProfile } from '../../../services/authService';

const PROFILE_FORM_FIELDS = new Set(['name', 'phone']);

export function useProfile() {
  const { message } = App.useApp();
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedTick, setLoadedTick] = useState(-1);
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const refetch = useCallback(() => {
    setError(null);
    setRefreshTick((prev) => prev + 1);
  }, []);

  const clearSubmitError = useCallback(() => {
    setSubmitError(null);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    getProfile()
      .then((data) => {
        if (isCancelled) return;
        setProfile(data);
        setError(null);
        setLoadedTick(refreshTick);
        if (data) {
          updateUser(data);
        }
      })
      .catch((requestError) => {
        if (isCancelled) return;
        setError(requestError);
        setLoadedTick(refreshTick);
      });

    return () => {
      isCancelled = true;
    };
  }, [refreshTick, updateUser]);

  const saveProfile = useCallback(
    async (values, form) => {
      setIsSaving(true);
      setSubmitError(null);

      try {
        const result = await updateProfile({
          name: values.name,
          phone: values.phone,
          image: values.image,
        });

        const savedProfile = result.data;
        if (savedProfile) {
          setProfile(savedProfile);
          updateUser(savedProfile);
        }

        message.success(result.message || 'Profile updated successfully');
        return savedProfile;
      } catch (err) {
        const fieldErrors = Array.isArray(err?.errors)
          ? err.errors.filter((item) => item?.field && PROFILE_FORM_FIELDS.has(item.field))
          : [];

        if (fieldErrors.length > 0 && form) {
          form.setFields(
            fieldErrors.map((item) => ({
              name: item.field,
              errors: [item.message],
            }))
          );
        }

        // The photo has no form field, so its error (e.g. "Invalid image") is shown in the alert
        const imageError = err?.errors?.find((item) => item?.field === 'image');
        if (imageError) {
          setSubmitError(imageError.message);
        } else if (fieldErrors.length === 0 || !form) {
          setSubmitError(err?.message || 'Unable to update your profile. Please try again.');
        }

        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [message, updateUser]
  );

  const isLoading = loadedTick !== refreshTick;

  return {
    profile,
    isLoading,
    error: !isLoading ? error : null,
    isSaving,
    submitError,
    clearSubmitError,
    refetch,
    saveProfile,
  };
}
