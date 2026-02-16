from django.db import models
from django.conf import settings
from apps.lists.models import List


class Task(models.Model):
    """
    Task model - represents a task card in a list (like a Trello card).
    """
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]

    list = models.ForeignKey(
        List,
        on_delete=models.CASCADE,
        related_name='tasks'
    )
    title = models.CharField(max_length=500)
    description = models.TextField(blank=True, null=True)
    position_order = models.FloatField(default=0, db_index=True)
    assignee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_tasks'
    )
    priority = models.CharField(
        max_length=10,
        choices=PRIORITY_CHOICES,
        default='medium'
    )
    due_date = models.DateTimeField(blank=True, null=True)
    is_completed = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='created_tasks'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tasks'
        ordering = ['position_order']
        indexes = [
            models.Index(fields=['list', 'position_order']),
            models.Index(fields=['assignee']),
            models.Index(fields=['due_date']),
            models.Index(fields=['is_completed']),
        ]

    def __str__(self):
        return f"{self.list.title} - {self.title}"


class Label(models.Model):
    """
    Label model - represents tags/labels for tasks.
    """
    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='labels'
    )
    name = models.CharField(max_length=100)
    color = models.CharField(max_length=7)  # Hex color code

    class Meta:
        db_table = 'labels'
        indexes = [
            models.Index(fields=['task']),
        ]

    def __str__(self):
        return f"{self.name} ({self.color})"


class Comment(models.Model):
    """
    Comment model - represents comments on tasks.
    """
    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='comments'
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='comments'
    )
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'comments'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['task', '-created_at']),
            models.Index(fields=['author']),
        ]

    def __str__(self):
        return f"{self.author.email} - {self.content[:50]}..."


class TaskAttachment(models.Model):
    """
    TaskAttachment model - represents file attachments for tasks.
    """
    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='attachments'
    )
    file = models.FileField(upload_to='task_attachments/%Y/%m/')
    file_name = models.CharField(max_length=255)
    file_size = models.IntegerField(help_text='File size in bytes')
    file_type = models.CharField(max_length=100, help_text='MIME type of the file')
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='uploaded_attachments'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'task_attachments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['task', '-created_at']),
            models.Index(fields=['uploaded_by']),
        ]

    def __str__(self):
        return f"{self.task.title} - {self.file_name}"


class TaskDependency(models.Model):
    """
    TaskDependency model - represents dependencies between tasks.
    For example: Task B depends on Task A (Task A must be completed before Task B)
    """
    DEPENDENCY_TYPE_CHOICES = [
        ('blocked_by', 'Blocked By'),  # This task is blocked by another task
        ('blocking', 'Blocking'),  # This task is blocking another task
    ]

    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='dependencies'
    )
    depends_on = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='dependent_tasks'
    )
    dependency_type = models.CharField(
        max_length=20,
        choices=DEPENDENCY_TYPE_CHOICES,
        default='blocked_by'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'task_dependencies'
        unique_together = ['task', 'depends_on']
        indexes = [
            models.Index(fields=['task']),
            models.Index(fields=['depends_on']),
        ]

    def __str__(self):
        return f"{self.task.title} -> {self.depends_on.title} ({self.dependency_type})"


class TaskTemplate(models.Model):
    """
    TaskTemplate model - represents predefined task templates for quick task creation.
    """
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]

    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    title_template = models.CharField(max_length=500, help_text="Default title for tasks created from this template")
    priority = models.CharField(
        max_length=10,
        choices=PRIORITY_CHOICES,
        default='medium'
    )
    due_days_from_now = models.IntegerField(
        null=True,
        blank=True,
        help_text="Number of days from now to set as due date (null for no due date)"
    )
    labels = models.JSONField(default=list, help_text="Array of {name, color} objects")
    is_public = models.BooleanField(default=True, help_text="Whether template is visible to all users")
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='created_templates'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'task_templates'
        ordering = ['name']
        indexes = [
            models.Index(fields=['created_by']),
            models.Index(fields=['is_public']),
        ]

    def __str__(self):
        return self.name
