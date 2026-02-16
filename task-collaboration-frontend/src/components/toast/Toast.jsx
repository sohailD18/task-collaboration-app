import { useEffect, useState } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';

const toastStyles = {
  success: {
    bg: 'bg-green-50 dark:bg-green-900/30',
    border: 'border-green-200 dark:border-green-700',
    icon: 'text-green-600 dark:text-green-400',
    text: 'text-gray-900 dark:text-gray-100',
    Icon: CheckCircle,
  },
  error: {
    bg: 'bg-red-50 dark:bg-red-900/30',
    border: 'border-red-200 dark:border-red-700',
    icon: 'text-red-600 dark:text-red-400',
    text: 'text-gray-900 dark:text-gray-100',
    Icon: AlertCircle,
  },
  warning: {
    bg: 'bg-yellow-50 dark:bg-yellow-900/30',
    border: 'border-yellow-200 dark:border-yellow-700',
    icon: 'text-yellow-600 dark:text-yellow-400',
    text: 'text-gray-900 dark:text-gray-100',
    Icon: AlertTriangle,
  },
  info: {
    bg: 'bg-blue-50 dark:bg-blue-900/30',
    border: 'border-blue-200 dark:border-blue-700',
    icon: 'text-blue-600 dark:text-blue-400',
    text: 'text-gray-900 dark:text-gray-100',
    Icon: Info,
  },
};

export default function Toast({ toast, onClose }) {
  const [isExiting, setIsExiting] = useState(false);
  const { bg, border, icon, text, Icon } = toastStyles[toast.type] || toastStyles.info;

  useEffect(() => {
    if (toast.duration === 0) return;

    const startTime = Date.now();
    const remaining = toast.duration - (Date.now() - startTime);

    const timeout = setTimeout(() => {
      setIsExiting(true);
      setTimeout(onClose, 300);
    }, remaining);

    return () => clearTimeout(timeout);
  }, [toast.duration, onClose]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(onClose, 300);
  };

  return (
    <div
      className={`${bg} ${border} border rounded-lg shadow-lg p-4 min-w-[300px] max-w-md transition-all duration-300 ${
        isExiting ? 'opacity-0 translate-x-full' : 'opacity-100 translate-x-0'
      }`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 ${icon} flex-shrink-0 mt-0.5`} />
        <div className="flex-1">
          <p className={`text-sm font-medium ${text}`}>{toast.message}</p>
        </div>
        <button
          onClick={handleClose}
          className={`flex-shrink-0 ${icon} hover:opacity-70 transition`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
