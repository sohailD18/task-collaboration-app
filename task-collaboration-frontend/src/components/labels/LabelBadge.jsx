import { X } from 'lucide-react';

export default function LabelBadge({ label, onDelete, size = 'md' }) {
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${sizeClasses[size]}`}
      style={{
        backgroundColor: `${label.color}20`,
        color: label.color,
        border: `1px solid ${label.color}40`,
      }}
    >
      {label.name}
      {onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(label);
          }}
          className="hover:bg-black/10 rounded-full p-0.5 transition"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
}
