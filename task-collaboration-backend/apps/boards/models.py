from django.db import models
from django.conf import settings


class Board(models.Model):
    """
    Board model - represents a project board (like a Trello board).
    """
    BACKGROUND_CHOICES = [
        ('#ffffff', 'White'),
        ('#f5f5f5', 'Light Gray'),
        ('#e3f2fd', 'Light Blue'),
        ('#e8f5e9', 'Light Green'),
        ('#fff3e0', 'Light Orange'),
        ('#fce4ec', 'Light Pink'),
        ('#f3e5f5', 'Light Purple'),
    ]

    title = models.CharField(max_length=255, db_index=True)
    description = models.TextField(blank=True, null=True)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='owned_boards'
    )
    background_color = models.CharField(
        max_length=7,
        choices=BACKGROUND_CHOICES,
        default='#ffffff'
    )
    is_public = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'boards'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['owner']),
            models.Index(fields=['title']),
        ]

    def __str__(self):
        return self.title


class BoardMember(models.Model):
    """
    BoardMember model - represents many-to-many relationship between boards and users.
    """
    ROLE_CHOICES = [
        ('owner', 'Owner'),
        ('admin', 'Admin'),
        ('member', 'Member'),
        ('viewer', 'Viewer'),
    ]

    board = models.ForeignKey(
        Board,
        on_delete=models.CASCADE,
        related_name='members'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='board_memberships'
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='member')
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'board_members'
        unique_together = ['board', 'user']
        indexes = [
            models.Index(fields=['board']),
            models.Index(fields=['user']),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.board.title} ({self.role})"


class ActivityLog(models.Model):
    """
    ActivityLog model - tracks all activities on a board.
    """
    ACTION_TYPE_CHOICES = [
        ('board_created', 'Board Created'),
        ('board_updated', 'Board Updated'),
        ('board_deleted', 'Board Deleted'),
        ('member_added', 'Member Added'),
        ('member_removed', 'Member Removed'),
        ('list_created', 'List Created'),
        ('list_updated', 'List Updated'),
        ('list_deleted', 'List Deleted'),
        ('list_reordered', 'List Reordered'),
        ('task_created', 'Task Created'),
        ('task_updated', 'Task Updated'),
        ('task_deleted', 'Task Deleted'),
        ('task_moved', 'Task Moved'),
        ('task_assigned', 'Task Assigned'),
        ('task_unassigned', 'Task Unassigned'),
    ]

    ENTITY_TYPE_CHOICES = [
        ('board', 'Board'),
        ('list', 'List'),
        ('task', 'Task'),
        ('member', 'Member'),
    ]

    board = models.ForeignKey(
        Board,
        on_delete=models.CASCADE,
        related_name='activities'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='activities'
    )
    action_type = models.CharField(max_length=20, choices=ACTION_TYPE_CHOICES)
    entity_type = models.CharField(max_length=10, choices=ENTITY_TYPE_CHOICES)
    entity_id = models.PositiveIntegerField()
    old_value = models.JSONField(blank=True, null=True)
    new_value = models.JSONField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'activity_log'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['board', '-created_at']),
            models.Index(fields=['user']),
            models.Index(fields=['entity_type', 'entity_id']),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.action_type} at {self.created_at}"
