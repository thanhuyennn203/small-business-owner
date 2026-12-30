import { CloseOutlined, LoadingOutlined, PictureOutlined, UploadOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useState } from 'react';
import { uploadImage } from '../../../services/uploadService';
import { getImageUrl } from '../../../utils/imageUrl';
import styles from './ImageUpload.module.css';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MB = 1024 * 1024;

function formatSize(bytes) {
  return bytes < MB
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / MB).toFixed(1)} MB`;
}

/**
 * Choose, preview, replace or remove one image.
 * value: the saved path (or null). The file is uploaded as soon as it is chosen,
 * but the form only saves the new path when the user clicks Save.
 */
export function ImageUpload({
  id,
  value,
  onChange,
  purpose,
  maxSizeMb = 2,
  label = 'image',
  onUploadingChange,
  onErrorChange,
  variant = 'default',
  emptyLabel,
}) {
  const [fileInfo, setFileInfo] = useState(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const setUploading = (next) => {
    setIsUploading(next);
    onUploadingChange?.(next);
  };

  const showError = (message) => {
    setError(message);
    onErrorChange?.(message);
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    // Clear the input so choosing the same file again still triggers a change
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showError('Only JPG, PNG or WebP images are allowed.');
      return;
    }
    if (file.size > maxSizeMb * MB) {
      showError(`Image must be ${maxSizeMb} MB or smaller.`);
      return;
    }

    showError('');
    setUploading(true);
    try {
      const url = await uploadImage(file, purpose);
      setFileInfo({ name: file.name, size: formatSize(file.size) });
      onChange?.(url);
    } catch (uploadError) {
      // Keep the previous image; only show what went wrong
      const fileError = uploadError.errors?.find(({ field }) => field === 'file');
      showError(fileError?.message || uploadError.message);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setFileInfo(null);
    showError('');
    onChange?.(null);
  };

  const fileInput = (
    <input
      id={id}
      type="file"
      accept={ALLOWED_TYPES.join(',')}
      aria-label={value ? `Replace ${label}` : `Choose ${label}`}
      disabled={isUploading}
      onChange={handleFile}
    />
  );

  if (variant === 'compact') {
    if (emptyLabel && !value) {
      return (
        <label className={`${styles.picker} ${styles.addButton} ${error ? styles.tileError : ''}`}>
          {isUploading ? <LoadingOutlined /> : <PictureOutlined />}
          <span>{isUploading ? 'Uploading…' : emptyLabel}</span>
          {fileInput}
        </label>
      );
    }
    return (
      <div className={styles.compact}>
        <label
          className={`${styles.picker} ${styles.tile} ${error ? styles.tileError : ''}`}
          title={value ? `Replace ${label}` : `Add ${label}`}
        >
          {isUploading ? (
            <LoadingOutlined />
          ) : value ? (
            <img className={styles.tileImage} src={getImageUrl(value)} alt="" />
          ) : (
            <PictureOutlined />
          )}
          {fileInput}
        </label>
        {value && !isUploading && (
          <button
            type="button"
            className={styles.tileRemove}
            aria-label={`Remove ${label}`}
            onClick={handleRemove}
          >
            <CloseOutlined />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={styles.field}>
      {value ? (
        <div className={styles.preview}>
          <img className={styles.image} src={getImageUrl(value)} alt={`${label} preview`} />
          <div className={styles.fileText}>
            <span className={styles.fileName}>{fileInfo?.name || 'Current image'}</span>
            {fileInfo && <span className={styles.hint}>{fileInfo.size}</span>}
          </div>
          <label className={styles.picker}>
            <span className={styles.replaceButton}>
              {isUploading ? <LoadingOutlined /> : 'Replace'}
            </span>
            {fileInput}
          </label>
          <Button
            type="text"
            className={styles.removeButton}
            disabled={isUploading}
            onClick={handleRemove}
          >
            Remove
          </Button>
        </div>
      ) : (
        <label className={styles.picker}>
          <span className={styles.dropZone}>
            <span className={styles.icon} aria-hidden="true">
              {isUploading ? <LoadingOutlined /> : <UploadOutlined />}
            </span>
            <span className={styles.dropText}>
              <span>
                <span className={styles.chooseLink}>
                  {isUploading ? 'Uploading…' : 'Choose a file'}
                </span>
                {!isUploading && ' or drop it here'}
              </span>
              <span className={styles.hint}>JPG, PNG or WebP, up to {maxSizeMb} MB.</span>
            </span>
          </span>
          {fileInput}
        </label>
      )}
      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
