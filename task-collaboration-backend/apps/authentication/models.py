from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Custom User model extending Django's AbstractUser.
    """
    email = models.EmailField(unique=True, max_length=254)
    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    avatar_url = models.URLField(max_length=500, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    class Meta:
        db_table = 'users'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['username']),
        ]

    def __str__(self):
        return self.email

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.username


class NotificationPreference(models.Model):
    """
    Model to store user email notification preferences.
    Users can control which types of notifications they receive.
    """
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='notification_preferences'
    )

    # Email notification preferences
    task_assigned = models.BooleanField(default=True, help_text="Receive email when assigned to a task")
    task_due_reminder = models.BooleanField(default=True, help_text="Receive email reminders before task due date")
    task_overdue = models.BooleanField(default=True, help_text="Receive email when task is overdue")
    task_completed = models.BooleanField(default=True, help_text="Receive email when assigned task is completed")
    new_comment = models.BooleanField(default=True, help_text="Receive email for new comments on tasks")
    board_invitation = models.BooleanField(default=True, help_text="Receive email when invited to a board")

    # Due date reminder settings
    reminder_days_before = models.IntegerField(
        default=1,
        help_text="Send reminder X days before due date"
    )

    # Global email toggle
    email_enabled = models.BooleanField(default=True, help_text="Master switch for all email notifications")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'notification_preferences'
        verbose_name = 'Notification Preference'
        verbose_name_plural = 'Notification Preferences'

    def __str__(self):
        return f"{self.user.email} - Preferences"
