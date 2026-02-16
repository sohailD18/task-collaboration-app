export default function FormSkeleton() {
  return (
    <div className="max-w-md w-full mx-4 animate-pulse">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-14 h-14 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
        </div>

        {/* Title */}
        <div className="h-9 bg-gray-200 dark:bg-gray-700 rounded w-48 mx-auto mb-2"></div>
        <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-64 mx-auto mb-8"></div>

        {/* Form Fields */}
        <div className="space-y-6">
          {/* Email Field */}
          <div>
            <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-28 mb-2"></div>
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
          </div>

          {/* Password Field */}
          <div>
            <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-28 mb-2"></div>
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
          </div>

          {/* Submit Button */}
          <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
        </div>

        {/* Link */}
        <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-48 mx-auto mt-6"></div>
      </div>
    </div>
  );
}
