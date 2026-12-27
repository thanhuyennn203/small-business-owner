import { useState } from 'react';
import {
  IMPORT_FILE_EXTENSION,
  IMPORT_MAX_FILE_SIZE_MB,
  IMPORT_TEMPLATE_FILE_NAME,
} from '../../../constants/ingredientImport';
import {
  getIngredientImportTemplate,
  importIngredients,
} from '../../../services/ingredientImportService';
import { downloadBlob } from '../../../utils/downloadBlob';

/** Returns the reason a file cannot be uploaded, or null when it is fine. */
function getFileProblem(file) {
  if (!file.name.toLowerCase().endsWith(IMPORT_FILE_EXTENSION)) {
    return `"${file.name}" is not an ${IMPORT_FILE_EXTENSION} file.`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > IMPORT_MAX_FILE_SIZE_MB * 1024 * 1024) {
    return `"${file.name}" is larger than ${IMPORT_MAX_FILE_SIZE_MB} MB.`;
  }
  return null;
}

/** The browser refuses to read a file that was edited or moved after it was chosen. */
async function isFileReadable(file) {
  try {
    await file.slice(0, 1).arrayBuffer();
    return true;
  } catch {
    return false;
  }
}

function getRowErrors(requestError) {
  return (requestError.errors ?? [])
    .filter((item) => item.row)
    .sort((first, second) => first.row - second.row);
}

function getImportFailure(requestError, fileName) {
  const { status, message } = requestError;
  if (!status) {
    // The server may have saved the rows even though the reply never arrived
    return {
      title: 'No reply from the server',
      message:
        'Check the ingredient list before you import this file again, so nothing is added twice.',
      rowErrors: [],
    };
  }
  if (status >= 500) {
    return { title: 'Import failed', message: 'Please try again later.', rowErrors: [] };
  }
  const rowErrors = getRowErrors(requestError);
  return {
    title: 'Nothing was imported',
    message: rowErrors.length
      ? `Fix the errors below in "${fileName}", save it and choose it again.`
      : message,
    rowErrors,
  };
}

/** State of the import screen: template download, chosen file, upload and its result. */
export function useIngredientImport({ onImported }) {
  const [file, setFile] = useState(null);
  const [failure, setFailure] = useState(null);
  const [importedCount, setImportedCount] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  const reset = () => {
    setFile(null);
    setFailure(null);
    setImportedCount(null);
    setDownloadError(null);
  };

  const chooseFile = (nextFile) => {
    const problem = getFileProblem(nextFile);
    setFile(problem ? null : nextFile);
    setFailure(problem ? { title: 'Choose another file', message: problem, rowErrors: [] } : null);
  };

  const removeFile = () => setFile(null);

  const downloadTemplate = async () => {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      downloadBlob(await getIngredientImportTemplate(), IMPORT_TEMPLATE_FILE_NAME);
    } catch {
      setDownloadError('Could not download the template. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const upload = async () => {
    if (!file || isUploading) return;
    setIsUploading(true);
    setFailure(null);
    try {
      if (!(await isFileReadable(file))) {
        setFile(null);
        setFailure({
          title: 'Choose the file again',
          message: `"${file.name}" was changed or moved after you chose it.`,
          rowErrors: [],
        });
        return;
      }
      const ingredients = await importIngredients(file);
      setImportedCount(ingredients.length);
      onImported();
    } catch (requestError) {
      setFailure(getImportFailure(requestError, file.name));
      // A rejected file has to be edited, and the browser cannot read it again after that
      if (requestError.status >= 400 && requestError.status < 500) setFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  return {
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
  };
}
