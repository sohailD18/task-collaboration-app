import { useState, useEffect } from 'react';
import { Upload, File, Trash2, Download, FileImage, FileText, Archive } from 'lucide-react';
import { tasksAPI } from '../../services/api';
import { showSuccess, showError, confirmDelete } from '../../utils/toast';
import { FileUploadProgress, FileUploadDropzone } from '../common/FileUploadProgress';

// File icon component based on file type
const FileIcon = ({ fileType, fileName }) => {
  const ext = fileName?.split('.').pop()?.toLowerCase() || '';

  if (ext === 'jpg' || ext === 'jpeg' || ext === 'png' || ext === 'gif') {
    return <FileImage className="w-5 h-5 text-green-500" />;
  } else if (ext === 'pdf') {
    return <FileText className="w-5 h-5 text-red-500" />;
  } else if (ext === 'zip' || ext === 'rar') {
    return <Archive className="w-5 h-5 text-yellow-500" />;
  } else {
    return <File className="w-5 h-5 text-blue-500" />;
  }
};

// Format file size
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

export default function AttachmentsSection({ task, currentUser }) {
  const [attachments, setAttachments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({
    progress: 0,
    status: 'idle', // idle, uploading, complete, error
    error: null,
  });

  useEffect(() => {
    fetchAttachments();
  }, [task]);

  const fetchAttachments = async () => {
    if (!task) return;
    setIsLoading(true);
    try {
      const response = await tasksAPI.getAttachments(task.id);
      setAttachments(response.data.results || response.data);
    } catch (error) {
      console.error('Failed to fetch attachments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (file) => {
    if (!file || !task) return;

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      showError('File size exceeds 10MB limit');
      setUploadProgress({ progress: 0, status: 'error', error: 'File size exceeds 10MB limit' });
      return;
    }

    setIsUploading(true);
    setUploadProgress({ progress: 0, status: 'uploading', error: null });

    try {
      // Create form data
      const formData = new FormData();
      formData.append('file', file);

      // Upload with progress tracking
      const response = await tasksAPI.uploadAttachment(task.id, formData, {
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(prev => ({ ...prev, progress }));
        },
      });

      setUploadProgress({ progress: 100, status: 'complete', error: null });
      showSuccess('File uploaded successfully');
      setShowUpload(false);
      fetchAttachments();

      // Reset progress after a delay
      setTimeout(() => {
        setUploadProgress({ progress: 0, status: 'idle', error: null });
      }, 2000);
    } catch (error) {
      setUploadProgress({ progress: 0, status: 'error', error: error.message || 'Failed to upload file' });
      showError(error, 'Failed to upload file');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (attachment) => {
    try {
      // Create download link with auth token
      const token = localStorage.getItem('access_token');
      const url = tasksAPI.getAttachmentUrl(attachment.id);

      // Fetch with authorization
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Download failed');

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = attachment.file_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      showError(error, 'Failed to download file');
    }
  };

  const handleDelete = async (attachment) => {
    const confirmed = await confirmDelete(attachment.file_name, {
      text: 'This action cannot be undone.',
    });
    if (confirmed) {
      try {
        await tasksAPI.deleteAttachment(attachment.id);
        showSuccess('Attachment deleted successfully');
        setAttachments(attachments.filter((a) => a.id !== attachment.id));
      } catch (error) {
        showError(error, 'Failed to delete attachment');
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Upload Button */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Attachments ({attachments.length})
        </h3>
        {!showUpload ? (
          <button
            onClick={() => setShowUpload(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            Upload File
          </button>
        ) : null}
      </div>

      {/* Upload Input */}
      {showUpload && (
        <div className="space-y-4">
          <FileUploadDropzone
            onFilesDrop={handleFileUpload}
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar,.mp4,.mp3"
            disabled={isUploading}
          />

          {/* Upload Progress */}
          {uploadProgress.status !== 'idle' && uploadProgress.progress > 0 && (
            <FileUploadProgress
              file={uploadProgress.file || { name: 'Uploading...', size: 0 }}
              progress={uploadProgress.progress}
              status={uploadProgress.status}
              error={uploadProgress.error}
              onCancel={() => {
                setShowUpload(false);
                setUploadProgress({ progress: 0, status: 'idle', error: null });
              }}
            />
          )}

          <button
            onClick={() => {
              setShowUpload(false);
              setUploadProgress({ progress: 0, status: 'idle', error: null });
            }}
            className="w-full px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          Loading attachments...
        </div>
      )}

      {/* Attachments List */}
      {!isLoading && attachments.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No attachments yet. Upload a file to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <FileIcon
                  fileType={attachment.file_type}
                  fileName={attachment.file_name}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {attachment.file_name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatFileSize(attachment.file_size)} • Uploaded by{' '}
                    {attachment.uploaded_by?.full_name || attachment.uploaded_by?.username || 'Unknown'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <button
                  onClick={() => handleDownload(attachment)}
                  className="p-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-gray-600 rounded-lg transition"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(attachment)}
                  className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-gray-600 rounded-lg transition"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
