import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import TaskCard from '../task/TaskCard';

export default function DraggableTask({ task, onClick }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    animateLayoutChanges: () => false, // Disable animations for better performance
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? 'none' : transition, // Remove transition during drag
    opacity: isDragging ? 0.5 : 1,
    cursor: isDragging ? 'grabbing' : 'grab',
    scale: isDragging ? 1.02 : 1,
    boxShadow: isDragging ? '0 10px 25px rgba(0,0,0,0.15)' : 'none',
    zIndex: isDragging ? 100 : 1,
  };

  const dragHandleProps = {
    ...attributes,
    ...listeners,
    style: { cursor: 'grab' },
  };

  return (
    <div ref={setNodeRef} style={style}>
      <TaskCard task={task} onClick={onClick} dragHandleProps={dragHandleProps} />
    </div>
  );
}
