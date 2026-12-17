import { useState, useCallback } from 'react';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB límite local de seguridad

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getFileCategory(file) {
  const mime = file.type || '';
  const name = (file.name || '').toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(name)) {
    return 'image';
  }
  if (
    mime.includes('pdf') ||
    mime.includes('word') ||
    mime.includes('text') ||
    /\.(pdf|docx?|txt|md|csv|xlsx?)$/.test(name)
  ) {
    return 'document';
  }
  if (/\.(js|jsx|ts|tsx|py|sh|ps1|json|html|css|sql|yml|yaml)$/.test(name)) {
    return 'code';
  }
  return 'generic';
}

export function useFileAttachments() {
  const [files, setFiles] = useState([]);
  const [attachmentNotice, setAttachmentNotice] = useState('');

  const addFiles = useCallback((fileList) => {
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    const rejected = [];

    setFiles((prev) => {
      const next = [...prev];
      for (const file of incoming) {
        if (file.size > MAX_FILE_SIZE_BYTES) {
          rejected.push(`${file.name} (supera 25 MB)`);
          continue;
        }
        const alreadyExists = next.some(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified
        );
        if (!alreadyExists) {
          next.push({
            id: `${file.name}-${file.size}-${file.lastModified}`,
            file,
            name: file.name,
            size: file.size,
            lastModified: file.lastModified,
            category: getFileCategory(file),
          });
        }
      }
      return next;
    });

    if (rejected.length > 0) {
      setAttachmentNotice(
        `No se adjuntaron: ${rejected.join(', ')}.`
      );
    } else {
      setAttachmentNotice(
        'Vista previa local · El backend aún no admite envío de archivos.'
      );
    }
  }, []);

  const removeFile = useCallback((id) => {
    setFiles((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) {
        setAttachmentNotice('');
      }
      return next;
    });
  }, []);

  const clearFiles = useCallback(() => {
    setFiles([]);
    setAttachmentNotice('');
  }, []);

  return {
    files,
    attachmentNotice,
    addFiles,
    removeFile,
    clearFiles,
  };
}
