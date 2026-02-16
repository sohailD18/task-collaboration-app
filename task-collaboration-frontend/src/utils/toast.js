import Swal from 'sweetalert2';

// Helper function to get theme-based colors
const getThemeColors = () => {
  const isDark = document.documentElement.classList.contains('dark');
  return {
    background: isDark ? '#1f2937' : '#ffffff',
    color: isDark ? '#f9fafb' : '#1f2937',
    iconColor: isDark ? '#60a5fa' : '#4f46e5',
  };
};

// Configure Toast mixin
const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: getThemeColors().background,
  color: getThemeColors().color,
  didOpen: (toast) => {
    const colors = getThemeColors();
    toast.style.background = colors.background;
    toast.style.color = colors.color;
    toast.addEventListener('mouseenter', Swal.stopTimer);
    toast.addEventListener('mouseleave', Swal.resumeTimer);
  },
});

// Toast notification functions
export const toast = {
  success: (message, options = {}) => {
    return Toast.fire({
      icon: 'success',
      title: message,
      ...options,
    });
  },

  error: (message, options = {}) => {
    return Toast.fire({
      icon: 'error',
      title: message,
      ...options,
    });
  },

  warning: (message, options = {}) => {
    return Toast.fire({
      icon: 'warning',
      title: message,
      ...options,
    });
  },

  info: (message, options = {}) => {
    return Toast.fire({
      icon: 'info',
      title: message,
      ...options,
    });
  },
};

// Confirm dialog
export const confirm = async (title, text = '', options = {}) => {
  const colors = getThemeColors();
  const result = await Swal.fire({
    title: title,
    text: text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#4f46e5',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Yes',
    cancelButtonText: 'Cancel',
    background: colors.background,
    color: colors.color,
    ...options,
  });
  return result.isConfirmed;
};

// Delete confirmation with custom message
export const confirmDelete = async (itemName, options = {}) => {
  return await confirm(
    `Delete "${itemName}"?`,
    'This action cannot be undone.',
    {
      confirmButtonText: 'Yes, delete it!',
      confirmButtonColor: '#dc2626',
      ...options,
    }
  );
};

// Async operation wrapper with loading state
export const withLoading = async (operation, loadingMessage = 'Loading...') => {
  const colors = getThemeColors();
  Swal.fire({
    title: loadingMessage,
    allowOutsideClick: false,
    background: colors.background,
    color: colors.color,
    didOpen: () => {
      Swal.showLoading();
    },
  });

  try {
    const result = await operation();
    Swal.close();
    return result;
  } catch (error) {
    Swal.close();
    throw error;
  }
};

// Success message after action
export const showSuccess = (message = 'Success!', options = {}) => {
  return toast.success(message, options);
};

// Error message for API errors
export const showError = (error, defaultMessage = 'Something went wrong') => {
  let message = defaultMessage;

  if (error?.response?.data?.detail) {
    message = error.response.data.detail;
  } else if (error?.response?.data?.message) {
    message = error.response.data.message;
  } else if (error?.message) {
    message = error.message;
  }

  return toast.error(message);
};

export default Swal;
