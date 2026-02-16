export default function ListColumnSkeleton() {
  return (
    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 w-80 flex-shrink-0 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="h-5 bg-gray-300 dark:bg-gray-700 rounded w-1/2"></div>
        <div className="w-5 h-5 bg-gray-300 dark:bg-gray-700 rounded"></div>
      </div>

      {/* Tasks */}
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded p-3 border border-gray-200 dark:border-gray-700">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    </div>
  );
}
