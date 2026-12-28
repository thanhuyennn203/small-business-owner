import { UserOutlined } from '@ant-design/icons';
import { Avatar, Button } from 'antd';
import { useRef, useState } from 'react';
import { uploadImage } from '../../../services/uploadService';
import {
  PROFILE_PHOTO_ACCEPT,
  getUserInitials,
  resolveUploadUrl,
  validatePhotoFile,
} from '../../../utils/profileHelpers';
import styles from '../pages/ProfilePage.module.css';

/**
 * Profile avatar & "Change photo" control.  
 * The file uploads as soon as it is chosen (POST /api/uploads, purpose "user");
 * the new path is saved to the profile only when the user clicks Save changes.
 * value: the image path (or null). onChange: called with the new path or null.
 */
export function ProfilePhotoField({ name, value, onChange, onUploadingChange, disabled = false }) {
  const inputRef = useRef(null);
  const [fileError, setFileError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const setUploading = (next) => {
    setIsUploading(next);
    onUploadingChange?.(next);
  };

  const initials = getUserInitials(name);
  const displaySrc = resolveUploadUrl(value);

  const handleTriggerPick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = async (event) => {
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
    setUploading(true);
    try {
      const url = await uploadImage(file, 'user');
      onChange?.(url);
    } catch (uploadError) {
      // Keep the current photo; only show what went wrong
      const fileErrorItem = uploadError.errors?.find(({ field }) => field === 'file');
      setFileError(
        fileErrorItem?.message || uploadError.message || 'Upload failed. Please try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setFileError(null);
    onChange?.(null);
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
        disabled={disabled || isUploading}
      />

      <div className={styles.photoActions}>
        <Button
          className={styles.photoButton}
          onClick={handleTriggerPick}
          loading={isUploading}
          disabled={disabled}
        >
          {isUploading ? 'Uploading…' : 'Change photo'}
        </Button>

        {value && !isUploading && (
          <Button
            type="text"
            size="small"
            className={styles.photoRemoveButton}
            onClick={handleRemove}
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
