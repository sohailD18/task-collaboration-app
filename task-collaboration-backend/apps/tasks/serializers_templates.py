from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import TaskTemplate

User = get_user_model()


class TaskTemplateSerializer(serializers.ModelSerializer):
    """Serializer for TaskTemplate model."""
    created_by = serializers.CharField(source='created_by.email', read_only=True)

    class Meta:
        model = TaskTemplate
        fields = ['id', 'name', 'description', 'title_template', 'priority',
                  'due_days_from_now', 'labels', 'is_public', 'created_by',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class TaskTemplateCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating task templates."""

    class Meta:
        model = TaskTemplate
        fields = ['name', 'description', 'title_template', 'priority',
                  'due_days_from_now', 'labels', 'is_public']

    def create(self, validated_data):
        validated_data['created_by'] = self.context['request'].user
        return TaskTemplate.objects.create(**validated_data)


class CreateTaskFromTemplateSerializer(serializers.Serializer):
    """Serializer for creating a task from a template."""
    list_id = serializers.IntegerField(help_text="ID of the list to create the task in")
    title = serializers.CharField(required=False, help_text="Optional custom title (overrides template)")
    assignee_id = serializers.IntegerField(required=False, allow_null=True, help_text="Optional assignee")
