from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Task, Label, Comment, TaskAttachment, TaskDependency
from apps.lists.models import List
from apps.authentication.serializers import UserSerializer

User = get_user_model()


class LabelSerializer(serializers.ModelSerializer):
    """Serializer for Label model."""
    class Meta:
        model = Label
        fields = ['id', 'name', 'color']
        read_only_fields = ['id']


class CommentSerializer(serializers.ModelSerializer):
    """Serializer for Comment model."""
    author = UserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'content', 'author', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class TaskSerializer(serializers.ModelSerializer):
    """Serializer for Task model."""
    list = serializers.IntegerField(source='list.id', read_only=True)
    assignee = UserSerializer(read_only=True)
    assignee_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    created_by = UserSerializer(read_only=True)
    labels = LabelSerializer(many=True, read_only=True)
    labels_data = serializers.ListField(
        child=serializers.DictField(),
        write_only=True,
        required=False
    )
    attachment_count = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = ['id', 'list', 'title', 'description', 'position_order',
                  'assignee', 'assignee_id', 'priority', 'due_date',
                  'is_completed', 'created_by', 'labels', 'labels_data',
                  'attachment_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_attachment_count(self, obj):
        return obj.attachments.count()

    def validate_assignee_id(self, value):
        if value is not None:
            try:
                User.objects.get(id=value)
            except User.DoesNotExist:
                raise serializers.ValidationError("User not found.")
        return value

    def update(self, instance, validated_data):
        labels_data = validated_data.pop('labels_data', None)

        # Update task fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update labels if labels_data is provided
        if labels_data is not None:
            # Clear existing labels
            instance.labels.all().delete()
            # Add new labels
            for label_data in labels_data:
                Label.objects.create(
                    task=instance,
                    name=label_data.get('name', ''),
                    color=label_data.get('color', '#6366f1')
                )

        return instance


class TaskCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating a new task."""
    list_id = serializers.IntegerField(write_only=True)
    labels = LabelSerializer(many=True, required=False)

    class Meta:
        model = Task
        fields = ['title', 'description', 'list_id', 'position_order',
                  'assignee_id', 'priority', 'due_date', 'labels']

    def validate_list_id(self, value):
        # Verify list exists
        try:
            list_obj = List.objects.select_related('board').get(id=value)
            # Verify user is a member of the board
            if not list_obj.board.members.filter(user=self.context['request'].user).exists():
                raise serializers.ValidationError("You don't have access to this list.")
            return value
        except List.DoesNotExist:
            raise serializers.ValidationError("List not found.")

    def create(self, validated_data):
        labels_data = validated_data.pop('labels', None)
        validated_data['created_by'] = self.context['request'].user

        # If position_order is not provided, place it at the end
        if 'position_order' not in validated_data or validated_data['position_order'] == 0:
            last_task = Task.objects.filter(
                list_id=validated_data['list_id']
            ).order_by('-position_order').first()
            validated_data['position_order'] = (last_task.position_order + 1) if last_task else 0

        task = Task.objects.create(**validated_data)

        # Create labels if provided
        if labels_data:
            for label_data in labels_data:
                Label.objects.create(task=task, **label_data)

        return task


class TaskMoveSerializer(serializers.Serializer):
    """Serializer for moving tasks between lists."""
    task_id = serializers.IntegerField()
    new_list_id = serializers.IntegerField()
    new_position_order = serializers.FloatField(required=False)


class TaskBulkUpdateSerializer(serializers.Serializer):
    """Serializer for bulk updating task positions."""
    tasks = serializers.ListField(
        child=serializers.DictField(),
        help_text="List of dictionaries with 'id' and 'position_order' keys"
    )

    def validate_tasks(self, value):
        if not value:
            raise serializers.ValidationError("Tasks list cannot be empty.")

        for item in value:
            if 'id' not in item or 'position_order' not in item:
                raise serializers.ValidationError(
                    "Each task must have 'id' and 'position_order' keys."
                )
        return value


class TaskSearchSerializer(serializers.Serializer):
    """Serializer for task search parameters."""
    query = serializers.CharField(required=False, allow_blank=True)
    board_id = serializers.IntegerField(required=False)
    assignee_id = serializers.IntegerField(required=False)
    priority = serializers.ChoiceField(
        choices=['low', 'medium', 'high', 'urgent'],
        required=False
    )
    is_completed = serializers.BooleanField(required=False)


class TaskAttachmentSerializer(serializers.ModelSerializer):
    """Serializer for TaskAttachment model."""
    uploaded_by = UserSerializer(read_only=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = TaskAttachment
        fields = ['id', 'file', 'file_name', 'file_size', 'file_type',
                  'uploaded_by', 'file_url', 'created_at']
        read_only_fields = ['id', 'uploaded_by', 'created_at']

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and hasattr(obj.file, 'url'):
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return None


class TaskAttachmentUploadSerializer(serializers.Serializer):
    """Serializer for uploading task attachments."""
    file = serializers.FileField(
        help_text="File to upload (max 10MB)"
    )

    def validate_file(self, value):
        # Check file size (max 10MB)
        max_size = 10 * 1024 * 1024  # 10MB in bytes
        if value.size > max_size:
            raise serializers.ValidationError(
                f"File size exceeds maximum limit of 10MB. "
                f"Your file is {value.size / (1024 * 1024):.2f}MB."
            )

        # Check file type (you can customize allowed types)
        allowed_extensions = ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx',
                              'xls', 'xlsx', 'txt', 'zip', 'rar', 'mp4', 'mp3']
        ext = value.name.split('.')[-1].lower()
        if ext not in allowed_extensions:
            raise serializers.ValidationError(
                f"File type '{ext}' is not allowed. "
                f"Allowed types: {', '.join(allowed_extensions)}"
            )

        return value


class TaskDependencySerializer(serializers.ModelSerializer):
    """Serializer for TaskDependency model."""
    task = serializers.IntegerField(source='task.id', read_only=True)
    task_title = serializers.CharField(source='task.title', read_only=True)
    depends_on = serializers.IntegerField(source='depends_on.id', read_only=True)
    depends_on_title = serializers.CharField(source='depends_on.title', read_only=True)

    class Meta:
        model = TaskDependency
        fields = ['id', 'task', 'task_title', 'depends_on', 'depends_on_title',
                  'dependency_type', 'created_at']
        read_only_fields = ['id', 'created_at']


class TaskDependencyCreateSerializer(serializers.Serializer):
    """Serializer for creating task dependencies."""
    depends_on_task_id = serializers.IntegerField(help_text="ID of the task this task depends on")

    def validate_depends_on_task_id(self, value):
        request = self.context.get('request')
        task_id = self.context.get('task_id')

        # Cannot depend on itself
        if value == task_id:
            raise serializers.ValidationError("A task cannot depend on itself.")

        # Verify the dependent task exists
        try:
            dep_task = Task.objects.get(id=value)
            # Verify user has access to both tasks
            if not dep_task.list.board.members.filter(user=request.user).exists():
                raise serializers.ValidationError("You don't have access to the specified task.")
        except Task.DoesNotExist:
            raise serializers.ValidationError("Task not found.")

        # Check for circular dependencies
        # If task B depends on task A, task A cannot depend on task B
        if TaskDependency.objects.filter(
            task=value,
            depends_on=task_id
        ).exists():
            raise serializers.ValidationError("Circular dependency detected.")

        # Check if dependency already exists
        if TaskDependency.objects.filter(
            task=task_id,
            depends_on=value
        ).exists():
            raise serializers.ValidationError("This dependency already exists.")

        return value


class TaskWithDependenciesSerializer(serializers.ModelSerializer):
    """Serializer for Task with dependencies included."""
    list = serializers.IntegerField(source='list.id', read_only=True)
    assignee = UserSerializer(read_only=True)
    created_by = UserSerializer(read_only=True)
    labels = LabelSerializer(many=True, read_only=True)
    blocked_by = serializers.SerializerMethodField()
    blocking = serializers.SerializerMethodField()
    attachment_count = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = ['id', 'list', 'title', 'description', 'position_order',
                  'assignee', 'priority', 'due_date', 'is_completed',
                  'created_by', 'labels', 'blocked_by', 'blocking',
                  'attachment_count', 'created_at', 'updated_at']

    def get_blocked_by(self, obj):
        """Get tasks that this task is blocked by (must be completed first)."""
        dependencies = TaskDependency.objects.filter(
            task=obj
        ).select_related('depends_on')
        return TaskDependencySerializer(dependencies, many=True).data

    def get_blocking(self, obj):
        """Get tasks that this task is blocking."""
        dependencies = TaskDependency.objects.filter(
            depends_on=obj
        ).select_related('task')
        return TaskDependencySerializer(dependencies, many=True).data

    def get_attachment_count(self, obj):
        return obj.attachments.count()
