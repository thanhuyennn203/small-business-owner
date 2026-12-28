import { DownloadOutlined, InboxOutlined } from '@ant-design/icons';
import { Alert, Button, Modal, Result, Typography, Upload } from 'antd';
import {
  IMPORT_FILE_EXTENSION,
  IMPORT_MAX_FILE_SIZE_MB,
  IMPORT_MAX_ROWS,
} from '../../../constants/ingredientImport';
import {
  IMPORT_UNAVAILABLE_MESSAGE,
  IS_IMPORT_AVAILABLE,
} from '../../../services/ingredientImportService';
import { useIngredientImport } from '../hooks/useIngredientImport';
import { ImportErrorTable } from './ImportErrorTable';
import styles from './ImportIngredientsModal.module.css';

export function ImportIngredientsModal({ open, onClose, onImported }) {
  const {
    file,
    failure,
    importedCount,
    isUploading,
    isDownloading,
    downloadError,
    chooseFile,
    removeFile,
    downloadTemplate,
    upload,
    reset,
  } = useIngredientImport({ onImported });
  const isDone = importedCount !== null;

  const footer = isDone
    ? [
        <Button key="another" onClick={reset}>
          Import another file
        </Button>,
        <Button key="done" type="primary" onClick={onClose}>
          Done
        </Button>,
      ]
    : [
        <Button key="cancel" onClick={onClose} disabled={isUploading}>
          Cancel
        </Button>,
        <Button
          key="import"
          type="primary"
          onClick={upload}
          disabled={!file || isUploading}
          loading={isUploading}
        >
          {isUploading ? 'Importing' : 'Import'}
        </Button>,
      ];

  return (
    <Modal
      className={styles.modal}
      title="Import ingredients"
      centered
      open={open}
      onCancel={onClose}
      afterClose={reset}
      closable={!isUploading}
      keyboard={!isUploading}
      mask={{ closable: false }}
      width="min(40rem, calc(100vw - 2rem))"
      footer={footer}
    >
      {isDone ? (
        <Result
          className={styles.result}
          status="success"
          title={`${importedCount} ${importedCount === 1 ? 'ingredient' : 'ingredients'} imported`}
          subTitle="The ingredient list is up to date."
        />
      ) : (
        <div className={styles.content}>
          {!IS_IMPORT_AVAILABLE && (
            <Alert
              type="info"
              showIcon
              title={IMPORT_UNAVAILABLE_MESSAGE}
              description="Set VITE_USE_MOCK=false and run the backend to import a file."
            />
          )}

          <section className={styles.template}>
            <Typography.Text className={styles.hint}>
              Fill in the template with up to {IMPORT_MAX_ROWS} ingredients and replace the example
              row. Category codes are on the Categories page.
            </Typography.Text>
            <Button
              icon={<DownloadOutlined />}
              onClick={downloadTemplate}
              loading={isDownloading}
              disabled={!IS_IMPORT_AVAILABLE}
            >
              Download template
            </Button>
          </section>
          {downloadError && <Alert type="error" showIcon title={downloadError} role="alert" />}

          <Upload.Dragger
            accept={IMPORT_FILE_EXTENSION}
            maxCount={1}
            fileList={file ? [file] : []}
            beforeUpload={(nextFile) => {
              chooseFile(nextFile);
              return false;
            }}
            onRemove={removeFile}
            disabled={isUploading || !IS_IMPORT_AVAILABLE}
          >
            <InboxOutlined className={styles.uploadIcon} />
            <p className={styles.uploadText}>Click or drag an {IMPORT_FILE_EXTENSION} file here</p>
            <Typography.Text className={styles.hint}>
              One file, up to {IMPORT_MAX_FILE_SIZE_MB} MB
            </Typography.Text>
          </Upload.Dragger>

          {failure && (
            <Alert
              type="error"
              showIcon
              title={failure.title}
              description={failure.message}
              role="alert"
            />
          )}
          {failure?.rowErrors.length > 0 && <ImportErrorTable errors={failure.rowErrors} />}
        </div>
      )}
    </Modal>
  );
}
