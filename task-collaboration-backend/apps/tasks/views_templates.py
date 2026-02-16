from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from django.utils import timezone
from datetime import timedelta
from .models import TaskTemplate, Task, Label
from .serializers_templates import (
    TaskTemplateSerializer,
    TaskTemplateCreateSerializer,
    CreateTaskFromTemplateSerializer,
)
from apps.lists.models import List
from apps.boards.models import Board, ActivityLog
from apps.boards.permissions import IsBoardMember


class TaskTemplateListCreateView(generics.ListCreateAPIView):
    """
    API endpoint for listing and creating task templates.
    """
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Show public templates and user's own templates
        return TaskTemplate.objects.filter(
            is_public=True
        ) | TaskTemplate.objects.filter(
            created_by=self.request.user
        )

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return TaskTemplateCreateSerializer
        return TaskTemplateSerializer

    @extend_schema(
        tags=['Task Templates'],
        summary="Get task templates",
        description="Get all available task templates"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Task Templates'],
        summary="Create task template",
        description="Create a new task template"
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class TaskTemplateDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    API endpoint for retrieving, updating and deleting a task template.
    """
    queryset = TaskTemplate.objects.all()
    serializer_class = TaskTemplateSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        # Only creator can update/delete
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated()]
        return [IsAuthenticated()]


@extend_schema(
    tags=['Task Templates'],
    summary="Create task from template",
    description="Create a new task based on a template"
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsBoardMember])
def create_task_from_template(request, template_id):
    """
    Create a new task from a template.
    """
    try:
        template = TaskTemplate.objects.get(id=template_id)
    except TaskTemplate.DoesNotExist:
        return Response(
            {'detail': 'Template not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = CreateTaskFromTemplateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    list_id = serializer.validated_data['list_id']
    custom_title = serializer.validated_data.get('title')
    assignee_id = serializer.validated_data.get('assignee_id')

    # Verify list exists and user has access
    try:
        list_obj = List.objects.select_related('board').get(id=list_id)
        if not list_obj.board.members.filter(user=request.user).exists():
            return Response(
                {'detail': "You don't have access to this list."},
                status=status.HTTP_403_FORBIDDEN
            )
    except List.DoesNotExist:
        return Response(
            {'detail': 'List not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Calculate due date if specified
    due_date = None
    if template.due_days_from_now is not None:
        due_date = timezone.now() + timedelta(days=template.due_days_from_now)

    # Create the task
    task = Task.objects.create(
        list=list_obj,
        title=custom_title or template.title_template,
        description=template.description,
        priority=template.priority,
        due_date=due_date,
        assignee_id=assignee_id,
        created_by=request.user,
    )

    # Create labels from template
    for label_data in template.labels:
        Label.objects.create(
            task=task,
            name=label_data.get('name', ''),
            color=label_data.get('color', '#6366f1')
        )

    # Log activity
    ActivityLog.objects.create(
        board=list_obj.board,
        user=request.user,
        action_type='task_created',
        entity_type='task',
        entity_id=task.id,
        new_value={'title': task.title, 'from_template': template.name}
    )

    # Return the created task
    from .serializers import TaskSerializer
    return Response(
        TaskSerializer(task).data,
        status=status.HTTP_201_CREATED
    )
