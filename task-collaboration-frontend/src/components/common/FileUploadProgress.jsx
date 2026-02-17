/**
 * File Upload Progress Component
 * Displays upload progress with file size, speed, and estimated time remaining
 */

import { useState, useEffect } from 'react'
import { X, File, Check, AlertCircle } from 'lucide-react'

export function FileUploadProgress({ file, progress, status, error, onCancel, onComplete }) {
  const [speed, setSpeed] = useState(0)
  const [timeRemaining, setTimeRemaining] = useState(null)

  useEffect(() => {
    if (status === 'uploading' && progress > 0) {
      // Calculate upload speed and time remaining
      const startTime = Date.now()
      const interval = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000 // seconds
        if (elapsed > 0) {
          const loaded = (progress / 100) * file.size
          const currentSpeed = loaded / elapsed // bytes per second
          setSpeed(currentSpeed)

          const remainingBytes = file.size - loaded
          const secondsRemaining = remainingBytes / currentSpeed
          setTimeRemaining(secondsRemaining)
        }
      }, 500)

      return () => clearInterval(interval)
    }
  }, [status, progress, file.size])

  useEffect(() => {
    if (status === 'complete' && onComplete) {
      onComplete()
    }
  }, [status, onComplete])

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const formatTime = (seconds) => {
    if (!seconds || !isFinite(seconds)) return '--'
    if (seconds < 60) return `${Math.round(seconds)}s`
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`
    return `${Math.round(seconds / 3600)}h`
  }

  const getStatusIcon = () => {
    switch (status) {
      case 'complete':
        return <Check className="w-5 h-5 text-green-500" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      default:
        return <File className="w-5 h-5 text-indigo-500" />
    }
  }

  const getStatusColor = () => {
    switch (status) {
      case 'complete':
        return 'bg-green-500'
      case 'error':
        return 'bg-red-500'
      case 'uploading':
        return 'bg-indigo-500'
      default:
        return 'bg-gray-500'
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
      {/* File Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {getStatusIcon()}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {file.name}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {formatBytes(file.size)}
            </p>
          </div>
        </div>
        {status !== 'complete' && (
          <button
            onClick={onCancel}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
            aria-label="Cancel upload"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Progress Bar */}
      {status === 'uploading' && (
        <div className="mb-2">
          <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
            <span>Uploading...</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full ${getStatusColor()} transition-all duration-300 ease-out`}
              style={{ width: `${progress}%` }}
            >
              <div className="h-full w-full animate-pulse opacity-75" />
            </div>
          </div>
        </div>
      )}

      {/* Upload Stats */}
      {status === 'uploading' && progress > 0 && (
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>{formatBytes(speed)}/s</span>
          <span>{formatTime(timeRemaining)} remaining</span>
        </div>
      )}

      {/* Error Message */}
      {status === 'error' && error && (
        <div className="mt-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded px-2 py-1">
          {error}
        </div>
      )}

      {/* Complete Message */}
      {status === 'complete' && (
        <div className="mt-2 text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 rounded px-2 py-1">
          Upload complete!
        </div>
      )}
    </div>
  )
}

/**
 * File Upload Dropzone Component
 */
export function FileUploadDropzone({ onFilesDrop, accept = '*', multiple = false, disabled = false }) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = (e) => {
    e.preventDefault()
    if (!disabled) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)

    if (disabled) return

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      onFilesDrop(multiple ? files : files[0])
    }
  }

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files)
    if (files.length > 0) {
      onFilesDrop(multiple ? files : files[0])
    }
    // Reset input
    e.target.value = ''
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative border-2 border-dashed rounded-lg p-8 text-center transition-colors
        ${isDragging
          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
          : 'border-gray-300 dark:border-gray-600 hover:border-indigo-400 dark:hover:border-indigo-500'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }
      `}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
        disabled={disabled}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />
      <div className="flex flex-col items-center gap-3">
        <div className={`
          p-3 rounded-full transition-colors
          ${isDragging ? 'bg-indigo-100 dark:bg-indigo-900/30' : 'bg-gray-100 dark:bg-gray-800'}
        `}>
          <File className={`w-8 h-8 ${isDragging ? 'text-indigo-500' : 'text-gray-400'}`} />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900 dark:text-white">
            {isDragging ? 'Drop files here' : 'Drop files or click to upload'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {multiple ? 'You can upload multiple files' : 'Maximum file size: 10MB'}
          </p>
        </div>
      </div>
    </div>
  )
}

/**
 * Upload Queue Manager Component
 */
export function UploadQueue({ uploads, onRemove }) {
  if (uploads.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900 dark:text-white">
          Uploading {uploads.length} {uploads.length === 1 ? 'file' : 'files'}
        </h3>
        <button
          onClick={() => uploads.forEach(u => onRemove(u.id))}
          className="text-xs text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          Cancel All
        </button>
      </div>
      <div className="space-y-2">
        {uploads.map((upload) => (
          <FileUploadProgress
            key={upload.id}
            file={upload.file}
            progress={upload.progress}
            status={upload.status}
            error={upload.error}
            onCancel={() => onRemove(upload.id)}
          />
        ))}
      </div>
    </div>
  )
}
