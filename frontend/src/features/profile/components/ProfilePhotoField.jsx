import { UserOutlined } from '@ant-design/icons';
import { Avatar, Button } from 'antd';
import { useEffect, useRef, useState } from 'react';
import {
  PROFILE_PHOTO_ACCEPT,
  getUserInitials,
  resolveUploadUrl,
  validatePhotoFile,
} from '../../../utils/profileHelpers';
import styles from '../pages/ProfilePage.module.css';

/**
 * Profile avatar & "Change photo" form UI (prepared for the separate image-upload task).
 * Currently validates JPG/PNG/WebP (max 2 MB) and previews locally without calling POST /api/uploads.
 * TODO(upload-image): Connect POST /api/uploads (purpose: "user") and persist `image` via PUT /api/auth/me.
 */
export function ProfilePhotoField({ name, image, disabled = false, onFileSelect }) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileError, setFileError] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const initials = getUserInitials(name);
  const displaySrc = previewUrl || resolveUploadUrl(image);

  const handleTriggerPick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    // Reset input value so selecting the same file again still triggers onChange
    event.target.value = '';
    if (!file) return;

    const validationError = validatePhotoFile(file);
    if (validationError) {
      setFileError(validationError);
      return;
    }

    setFileError(null);
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    onFileSelect?.(file);
  };

  const handleRemovePreview = () => {
    setFileError(null);
    setPreviewUrl(null);
    onFileSelect?.(null);
  };

  return (
    <div className={styles.avatarBlock}>
      <Avatar
        className={styles.profileAvatar}
        size={104}
        src={displaySrc || undefined}
        alt={name ? `${name} avatar` : 'Profile avatar'}
        icon={!displaySrc && !initials ? <UserOutlined /> : undefined}
      >
        {initials || null}
      </Avatar>

      <input
        ref={inputRef}
        type="file"
        accept={PROFILE_PHOTO_ACCEPT}
        className={styles.hiddenFileInput}
        onChange={handleFileChange}
        aria-label="Choose profile photo"
        disabled={disabled}
      />

      <div className={styles.photoActions}>
        <Button className={styles.photoButton} onClick={handleTriggerPick} disabled={disabled}>
          Change photo
        </Button>

        {previewUrl && (
          <Button
            type="text"
            size="small"
            className={styles.photoRemoveButton}
            onClick={handleRemovePreview}
            disabled={disabled}
          >
            Remove
          </Button>
        )}
      </div>

      <p className={styles.photoHint}>JPG, PNG or WebP, up to 2 MB.</p>

      {fileError && (
        <p className={styles.photoError} role="alert">
          {fileError}
        </p>
      )}
    </div>
  );
}
