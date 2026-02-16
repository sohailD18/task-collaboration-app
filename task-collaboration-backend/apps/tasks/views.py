from rest_framework import status, generics, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters.rest_framework import DjangoFilterBackend
from django.db import transaction
from drf_spectacular.utils import extend_schema, OpenApiParameter
from .models import Task, Label, Comment, TaskAttachment, TaskDependency
from .serializers import (
    TaskSerializer,
    TaskCreateSerializer,
    TaskMoveSerializer,
    TaskBulkUpdateSerializer,
    TaskSearchSerializer,
    CommentSerializer,
    LabelSerializer,
    TaskAttachmentSerializer,
    TaskAttachmentUploadSerializer,
    TaskDependencySerializer,
    TaskDependencyCreateSerializer,
)
from apps.lists.models import List
from apps.boards.models import Board, ActivityLog
from apps.boards.permissions import IsBoardMember, IsBoardOwnerOrAdmin
from apps.core.email_service import (
    send_task_assigned_email,
    send_task_completed_notification,
    send_comment_notification,
)


class ListTasksView(generics.ListCreateAPIView):
    """
    API endpoint for listing and creating tasks in a list.
    """
    permission_classes = [IsAuthenticated, IsBoardMember]

    def get_queryset(self):
        list_id = self.kwargs['list_id']
        return Task.objects.filter(list_id=list_id).select_related(
            'assignee', 'created_by', 'list'
        ).prefetch_related('labels')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return TaskCreateSerializer
        return TaskSerializer

    @extend_schema(
        tags=['Tasks'],
        summary="Get list tasks",
        description="Get all tasks in a specific list"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Tasks'],
        summary="Create a new task",
        description="Create a new task in a list"
    )
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        task = serializer.save()

        # Log activity
        list_obj = List.objects.get(id=serializer.validated_data['list_id'])
        ActivityLog.objects.create(
            board=list_obj.board,
            user=request.user,
            action_type='task_created',
            entity_type='task',
            entity_id=task.id,
            new_value={'title': task.title}
        )

        return Response(TaskSerializer(task).data, status=status.HTTP_201_CREATED)


class TaskDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    API endpoint for retrieving, updating and deleting a specific task.
    """
    queryset = Task.objects.select_related('assignee', 'created_by', 'list').prefetch_related('labels')
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsBoardMember]
    lookup_field = 'id'

    def get_permissions(self):
        # Only DELETE requires Owner/Admin
        # Members can update tasks (especially ones they're assigned to)
        if self.request.method == 'DELETE':
            return [IsAuthenticated(), IsBoardOwnerOrAdmin()]
        return [IsAuthenticated(), IsBoardMember()]

    @extend_schema(
        tags=['Tasks'],
        summary="Get task details",
        description="Get detailed information about a specific task"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Tasks'],
        summary="Update task",
        description="Update task details (any board member can update)"
    )
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(
        tags=['Tasks'],
        summary="Partially update task",
        description="Partially update task details (any board member can update)"
    )
    def patch(self, request, *args, **kwargs):
        # Check if task is being marked as completed
        task = self.get_object()
        was_completed = task.is_completed

        # Perform the update
        response = super().patch(request, *args, **kwargs)

        # Check if task was just marked as completed
        if response.status_code == status.HTTP_200_OK:
            task.refresh_from_db()
            if not was_completed and task.is_completed:
                # Send email notification
                send_task_completed_notification(task)

        return response

    @extend_schema(
        tags=['Tasks'],
        summary="Delete task",
        description="Delete a task (owner/admin only)"
    )
    def delete(self, request, *args, **kwargs):
        task = self.get_object()
        board = task.list.board

        # Log activity before deletion
        ActivityLog.objects.create(
            board=board,
            user=request.user,
            action_type='task_deleted',
            entity_type='task',
            entity_id=task.id,
            old_value={'title': task.title}
        )

        return super().delete(request, *args, **kwargs)


@extend_schema(
    tags=['Tasks'],
    summary="Assign task to user",
    description="Assign a task to a user"
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsBoardMember])
def assign_task(request, task_id):
    """
    Assign a task to a user.
    """
    try:
        task = Task.objects.select_related('list__board').get(id=task_id)
    except Task.DoesNotExist:
        return Response(
            {'detail': 'Task not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    user_id = request.data.get('user_id')
    if not user_id:
        return Response(
            {'detail': 'user_id is required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        from django.contrib.auth import get_user_model
        User = get_user_model()
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response(
            {'detail': 'User not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    old_assignee_id = task.assignee_id
    task.assignee = user
    task.save()

    # Log activity
    ActivityLog.objects.create(
        board=task.list.board,
        user=request.user,
        action_type='task_assigned',
        entity_type='task',
        entity_id=task.id,
        old_value={'assignee_id': old_assignee_id},
        new_value={'assignee_id': user_id}
    )

    # Send email notification
    send_task_assigned_email(task, user)

    return Response(TaskSerializer(task).data, status=status.HTTP_200_OK)


@extend_schema(
    tags=['Tasks'],
    summary="Unassign task",
    description="Remove task assignment"
)
@api_view(['DELETE'])
@permission_classes([IsAuthenticated, IsBoardMember])
def unassign_task(request, task_id):
    """
    Remove task assignment.
    """
    try:
        task = Task.objects.select_related('list__board').get(id=task_id)
    except Task.DoesNotExist:
        return Response(
            {'detail': 'Task not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    old_assignee_id = task.assignee_id
    task.assignee = None
    task.save()

    # Log activity
    ActivityLog.objects.create(
        board=task.list.board,
        user=request.user,
        action_type='task_unassigned',
        entity_type='task',
        entity_id=task.id,
        old_value={'assignee_id': old_assignee_id}
    )

    return Response(TaskSerializer(task).data, status=status.HTTP_200_OK)


@extend_schema(
    tags=['Tasks'],
    summary="Move task between lists",
    description="Move a task to a different list or change its position"
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsBoardMember])
def move_task(request):
    """
    Move a task to a different list or change its position.
    """
    serializer = TaskMoveSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        task = Task.objects.select_related('list__board').get(
            id=serializer.validated_data['task_id']
        )
        new_list = List.objects.select_related('board').get(
            id=serializer.validated_data['new_list_id']
        )
    except (Task.DoesNotExist, List.DoesNotExist):
        return Response(
            {'detail': 'Task or list not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    old_list_id = task.list_id
    old_position = task.position_order

    task.list = new_list
    task.position_order = serializer.validated_data.get('new_position_order', 0)
    task.save()

    # Log activity
    ActivityLog.objects.create(
        board=new_list.board,
        user=request.user,
        action_type='task_moved',
        entity_type='task',
        entity_id=task.id,
        old_value={'list_id': old_list_id, 'position_order': old_position},
        new_value={'list_id': new_list.id, 'position_order': task.position_order}
    )

    return Response(TaskSerializer(task).data, status=status.HTTP_200_OK)


@extend_schema(
    tags=['Tasks'],
    summary="Bulk update task positions",
    description="Update positions for multiple tasks at once"
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsBoardOwnerOrAdmin])
def bulk_update_tasks(request):
    """
    Bulk update task positions.
    """
    serializer = TaskBulkUpdateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        with transaction.atomic():
            updated_tasks = []
            for item in serializer.validated_data['tasks']:
                task = Task.objects.select_related('list__board').get(id=item['id'])
                task.position_order = item['position_order']
                task.save()
                updated_tasks.append(task)

        return Response(
            TaskSerializer(updated_tasks, many=True).data,
            status=status.HTTP_200_OK
        )

    except Task.DoesNotExist:
        return Response(
            {'detail': 'One or more tasks not found.'},
            status=status.HTTP_404_NOT_FOUND
        )


@extend_schema(
    tags=['Tasks'],
    summary="Search tasks",
    description="Search tasks across all boards"
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_tasks(request):
    """
    Search tasks across all accessible boards.
    Query parameters: query, board_id, assignee_id, priority, is_completed
    """
    serializer = TaskSearchSerializer(data=request.query_params)
    serializer.is_valid(raise_exception=True)

    # Start with tasks from user's boards
    queryset = Task.objects.filter(
        list__board__members__user=request.user
    ).select_related('assignee', 'created_by', 'list').prefetch_related('labels').distinct()

    # Apply filters
    query = serializer.validated_data.get('query')
    if query:
        queryset = queryset.filter(title__icontains=query)

    board_id = serializer.validated_data.get('board_id')
    if board_id:
        queryset = queryset.filter(list__board_id=board_id)

    assignee_id = serializer.validated_data.get('assignee_id')
    if assignee_id:
        queryset = queryset.filter(assignee_id=assignee_id)

    priority = serializer.validated_data.get('priority')
    if priority:
        queryset = queryset.filter(priority=priority)

    is_completed = serializer.validated_data.get('is_completed')
    if is_completed is not None:
        queryset = queryset.filter(is_completed=is_completed)

    # Paginate results
    from rest_framework.pagination import PageNumberPagination
    paginator = PageNumberPagination()
    paginator.page_size = 20
    result_page = paginator.paginate_queryset(queryset, request)

    return paginator.get_paginated_response(
        TaskSerializer(result_page, many=True).data
    )


# Label Management Views
@extend_schema(
    tags=['Labels'],
    summary="Create label",
    description="Create a new label for a task"
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsBoardMember])
def create_label(request, task_id):
    """
    Create a new label for a task.
    """
    try:
        task = Task.objects.select_related('list__board').get(id=task_id)
    except Task.DoesNotExist:
        return Response(
            {'detail': 'Task not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    name = request.data.get('name')
    color = request.data.get('color', '#6366f1')

    if not name:
        return Response(
            {'detail': 'name is required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    label = Label.objects.create(task=task, name=name, color=color)
    return Response(LabelSerializer(label).data, status=status.HTTP_201_CREATED)


@extend_schema(
    tags=['Labels'],
    summary="Update label",
    description="Update a label"
)
@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated, IsBoardMember])
def update_label(request, label_id):
    """
    Update a label.
    """
    try:
        label = Label.objects.select_related('task__list__board').get(id=label_id)
    except Label.DoesNotExist:
        return Response(
            {'detail': 'Label not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    name = request.data.get('name', label.name)
    color = request.data.get('color', label.color)

    label.name = name
    label.color = color
    label.save()

    return Response(LabelSerializer(label).data, status=status.HTTP_200_OK)


@extend_schema(
    tags=['Labels'],
    summary="Delete label",
    description="Delete a label"
)
@api_view(['DELETE'])
@permission_classes([IsAuthenticated, IsBoardMember])
def delete_label(request, label_id):
    """
    Delete a label.
    """
    try:
        label = Label.objects.select_related('task__list__board').get(id=label_id)
    except Label.DoesNotExist:
        return Response(
            {'detail': 'Label not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    label.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# Comments Views
class TaskCommentsView(generics.ListCreateAPIView):
    """
    API endpoint for listing and creating comments on a task.
    """
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated, IsBoardMember]

    def get_queryset(self):
        task_id = self.kwargs['task_id']
        return Comment.objects.filter(task_id=task_id).select_related('author')

    @extend_schema(
        tags=['Comments'],
        summary="Get task comments",
        description="Get all comments for a specific task"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Comments'],
        summary="Create comment",
        description="Create a new comment on a task"
    )
    def post(self, request, *args, **kwargs):
        task_id = self.kwargs['task_id']
        try:
            task = Task.objects.select_related('list__board').get(id=task_id)
        except Task.DoesNotExist:
            return Response(
                {'detail': 'Task not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        comment = serializer.save(task=task, author=request.user)

        # Send email notification
        send_comment_notification(comment)

        return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    tags=['Comments'],
    summary="Update comment",
    description="Update a comment (only by author)"
)
@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_comment(request, comment_id):
    """
    Update a comment (only by author).
    """
    try:
        comment = Comment.objects.select_related('task__list__board', 'author').get(id=comment_id)
    except Comment.DoesNotExist:
        return Response(
            {'detail': 'Comment not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is the author
    if comment.author != request.user:
        return Response(
            {'detail': 'You can only edit your own comments.'},
            status=status.HTTP_403_FORBIDDEN
        )

    serializer = CommentSerializer(comment, data=request.data, partial=request.method == 'PATCH')
    serializer.is_valid(raise_exception=True)
    serializer.save()

    return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    tags=['Comments'],
    summary="Delete comment",
    description="Delete a comment (only by author)"
)
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_comment(request, comment_id):
    """
    Delete a comment (only by author).
    """
    try:
        comment = Comment.objects.select_related('author').get(id=comment_id)
    except Comment.DoesNotExist:
        return Response(
            {'detail': 'Comment not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is the author
    if comment.author != request.user:
        return Response(
            {'detail': 'You can only delete your own comments.'},
            status=status.HTTP_403_FORBIDDEN
        )

    comment.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# File Attachments Views
class TaskAttachmentsView(generics.ListCreateAPIView):
    """
    API endpoint for listing and uploading file attachments for a task.
    """
    serializer_class = TaskAttachmentSerializer
    permission_classes = [IsAuthenticated, IsBoardMember]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        task_id = self.kwargs['task_id']
        return TaskAttachment.objects.filter(
            task_id=task_id
        ).select_related('uploaded_by')

    @extend_schema(
        tags=['Attachments'],
        summary="Get task attachments",
        description="Get all file attachments for a specific task"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Attachments'],
        summary="Upload file attachment",
        description="Upload a file attachment to a task (max 10MB)"
    )
    def post(self, request, *args, **kwargs):
        task_id = self.kwargs['task_id']
        try:
            task = Task.objects.select_related('list__board').get(id=task_id)
        except Task.DoesNotExist:
            return Response(
                {'detail': 'Task not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = TaskAttachmentUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        uploaded_file = serializer.validated_data['file']

        # Create attachment
        attachment = TaskAttachment.objects.create(
            task=task,
            file=uploaded_file,
            file_name=uploaded_file.name,
            file_size=uploaded_file.size,
            file_type=uploaded_file.content_type,
            uploaded_by=request.user
        )

        # Log activity
        ActivityLog.objects.create(
            board=task.list.board,
            user=request.user,
            action_type='attachment_added',
            entity_type='attachment',
            entity_id=attachment.id,
            new_value={'file_name': attachment.file_name}
        )

        return Response(
            TaskAttachmentSerializer(attachment, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )


@extend_schema(
    tags=['Attachments'],
    summary="Download file attachment",
    description="Download a specific file attachment"
)
@api_view(['GET'])
@permission_classes([IsAuthenticated, IsBoardMember])
def download_attachment(request, attachment_id):
    """
    Download a file attachment.
    """
    try:
        attachment = TaskAttachment.objects.select_related(
            'task__list__board'
        ).get(id=attachment_id)
    except TaskAttachment.DoesNotExist:
        return Response(
            {'detail': 'Attachment not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    from django.http import FileResponse, Http404
    import os

    if attachment.file and os.path.exists(attachment.file.path):
        response = FileResponse(attachment.file.open('rb'))
        response['Content-Disposition'] = f'attachment; filename="{attachment.file_name}"'
        response['Content-Type'] = attachment.file_type
        return response
    else:
        raise Http404("File not found on server")


@extend_schema(
    tags=['Attachments'],
    summary="Delete file attachment",
    description="Delete a file attachment"
)
@api_view(['DELETE'])
@permission_classes([IsAuthenticated, IsBoardOwnerOrAdmin])
def delete_attachment(request, attachment_id):
    """
    Delete a file attachment.
    """
    try:
        attachment = TaskAttachment.objects.select_related(
            'task__list__board', 'uploaded_by'
        ).get(id=attachment_id)
    except TaskAttachment.DoesNotExist:
        return Response(
            {'detail': 'Attachment not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Log activity before deletion
    ActivityLog.objects.create(
        board=attachment.task.list.board,
        user=request.user,
        action_type='attachment_deleted',
        entity_type='attachment',
        entity_id=attachment.id,
        old_value={'file_name': attachment.file_name}
    )

    # Delete the file
    if attachment.file:
        attachment.file.delete()

    # Delete the database record
    attachment.delete()

    return Response(status=status.HTTP_204_NO_CONTENT)


# Task Dependencies Views
@extend_schema(
    tags=['Task Dependencies'],
    summary="Get task dependencies",
    description="Get all dependencies for a specific task"
)
@api_view(['GET'])
@permission_classes([IsAuthenticated, IsBoardMember])
def get_task_dependencies(request, task_id):
    """
    Get all dependencies for a task (both blocked_by and blocking).
    """
    try:
        task = Task.objects.select_related('list__board').get(id=task_id)
    except Task.DoesNotExist:
        return Response(
            {'detail': 'Task not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Get blocked by dependencies
    blocked_by = TaskDependency.objects.filter(
        task=task
    ).select_related('depends_on')

    # Get blocking dependencies
    blocking = TaskDependency.objects.filter(
        depends_on=task
    ).select_related('task')

    return Response({
        'blocked_by': TaskDependencySerializer(blocked_by, many=True).data,
        'blocking': TaskDependencySerializer(blocking, many=True).data,
    })


@extend_schema(
    tags=['Task Dependencies'],
    summary="Add task dependency",
    description="Add a dependency to a task (this task depends on another task)"
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsBoardMember])
def add_task_dependency(request, task_id):
    """
    Add a dependency to a task.
    """
    try:
        task = Task.objects.select_related('list__board').get(id=task_id)
    except Task.DoesNotExist:
        return Response(
            {'detail': 'Task not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = TaskDependencyCreateSerializer(
        data=request.data,
        context={'request': request, 'task_id': task_id}
    )
    serializer.is_valid(raise_exception=True)

    # Create dependency
    dependency = TaskDependency.objects.create(
        task=task,
        depends_on_id=serializer.validated_data['depends_on_task_id'],
        dependency_type='blocked_by'
    )

    # Log activity
    ActivityLog.objects.create(
        board=task.list.board,
        user=request.user,
        action_type='dependency_added',
        entity_type='dependency',
        entity_id=dependency.id,
        new_value={
            'task': task.title,
            'depends_on': dependency.depends_on.title
        }
    )

    return Response(
        TaskDependencySerializer(dependency).data,
        status=status.HTTP_201_CREATED
    )


@extend_schema(
    tags=['Task Dependencies'],
    summary="Delete task dependency",
    description="Remove a dependency from a task"
)
@api_view(['DELETE'])
@permission_classes([IsAuthenticated, IsBoardMember])
def delete_task_dependency(request, dependency_id):
    """
    Delete a task dependency.
    """
    try:
        dependency = TaskDependency.objects.select_related(
            'task__list__board',
            'depends_on'
        ).get(id=dependency_id)
    except TaskDependency.DoesNotExist:
        return Response(
            {'detail': 'Dependency not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Log activity before deletion
    ActivityLog.objects.create(
        board=dependency.task.list.board,
        user=request.user,
        action_type='dependency_removed',
        entity_type='dependency',
        entity_id=dependency.id,
        old_value={
            'task': dependency.task.title,
            'depends_on': dependency.depends_on.title
        }
    )

    dependency.delete()

    return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(
    tags=['Task Dependencies'],
    summary="Search tasks for dependency",
    description="Search for tasks in the same board that can be linked as dependencies"
)
@api_view(['GET'])
@permission_classes([IsAuthenticated, IsBoardMember])
def search_tasks_for_dependency(request, task_id):
    """
    Search for tasks in the same board that can be linked as dependencies.
    """
    try:
        task = Task.objects.select_related('list__board').get(id=task_id)
    except Task.DoesNotExist:
        return Response(
            {'detail': 'Task not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Get all tasks in the same board except the current task
    # and tasks that are already dependencies
    existing_deps = TaskDependency.objects.filter(
        task=task
    ).values_list('depends_on_id', flat=True)

    queryset = Task.objects.filter(
        list__board=task.list.board,
    ).exclude(
        id=task.id
    ).exclude(
        id__in=existing_deps
    ).select_related('assignee', 'list')

    # Apply search filter if provided
    query = request.query_params.get('query', '')
    if query:
        queryset = queryset.filter(title__icontains=query)

    # Serialize results
    from .serializers import TaskSerializer
    results = TaskSerializer(queryset[:20], many=True).data

    return Response({
        'results': results,
        'count': len(results)
    })
