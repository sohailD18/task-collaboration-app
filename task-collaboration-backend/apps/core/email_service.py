from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.conf import settings
from django.utils.html import strip_tags
import logging

logger = logging.getLogger(__name__)


class EmailService:
    """Service for sending emails."""

    @staticmethod
    def send_email(
        subject,
        plain_message,
        html_message=None,
        to_email=None,
        recipient_list=None,
        from_email=None
    ):
        """
        Send an email using Django's email backend.

        Args:
            subject: Email subject
            plain_message: Plain text version of email
            html_message: HTML version of email (optional)
            to_email: Single recipient email
            recipient_list: List of recipient emails (used if to_email is None)
            from_email: Sender email (defaults to settings.DEFAULT_FROM_EMAIL)

        Returns:
            bool: True if email sent successfully, False otherwise
        """
        if not settings.EMAIL_ENABLED:
            logger.info("Email is disabled. Skipping email send.")
            return False

        if not to_email and not recipient_list:
            logger.error("No recipient specified for email.")
            return False

        if to_email:
            recipient_list = [to_email]

        from_email = from_email or settings.DEFAULT_FROM_EMAIL

        try:
            msg = EmailMultiAlternatives(
                subject=subject,
                body=plain_message,
                from_email=from_email,
                to=recipient_list
            )

            if html_message:
                msg.attach_alternative(html_message, "text/html")

            msg.send()
            logger.info(f"Email sent successfully to {recipient_list}")
            return True

        except Exception as e:
            logger.error(f"Failed to send email: {str(e)}")
            return False

    @staticmethod
    def send_templated_email(
        template_prefix,
        context,
        subject,
        to_email=None,
        recipient_list=None
    ):
        """
        Send an email using Django templates.

        Args:
            template_prefix: Prefix for template files (e.g., 'emails/task_assigned')
            context: Context dictionary for template rendering
            subject: Email subject
            to_email: Single recipient email
            recipient_list: List of recipient emails

        Returns:
            bool: True if email sent successfully, False otherwise
        """
        try:
            # Render HTML template
            html_message = render_to_string(
                f'{template_prefix}.html',
                context
            )

            # Render plain text template (or strip HTML)
            try:
                plain_message = render_to_string(
                    f'{template_prefix}.txt',
                    context
                )
            except:
                plain_message = strip_tags(html_message)

            return EmailService.send_email(
                subject=subject,
                plain_message=plain_message,
                html_message=html_message,
                to_email=to_email,
                recipient_list=recipient_list
            )

        except Exception as e:
            logger.error(f"Failed to send templated email: {str(e)}")
            return False


# Specific email notification functions

def check_user_preferences(user, notification_type):
    """Check if user has enabled the specific notification type."""
    try:
        prefs = user.notification_preferences
        if not prefs.email_enabled:
            return False

        notification_fields = {
            'task_assigned': 'task_assigned',
            'task_due_reminder': 'task_due_reminder',
            'task_overdue': 'task_overdue',
            'task_completed': 'task_completed',
            'new_comment': 'new_comment',
            'board_invitation': 'board_invitation',
        }

        field_name = notification_fields.get(notification_type)
        if field_name:
            return getattr(prefs, field_name, True)

        return True
    except:
        # If preferences don't exist, default to True
        return True


def send_task_assigned_email(task, assignee):
    """Send email when a task is assigned to a user."""
    if not assignee.email:
        return False

    if not check_user_preferences(assignee, 'task_assigned'):
        return False

    context = {
        'task': task,
        'assignee': assignee,
        'board': task.list.board,
        'task_url': f"{settings.FRONTEND_URL}/boards/{task.list.board.id}",
    }

    return EmailService.send_templated_email(
        template_prefix='emails/task_assigned',
        context=context,
        subject=f'📋 Task Assigned: {task.title}',
        to_email=assignee.email
    )


def send_task_due_date_reminder(task, days_until_due):
    """Send email reminder for upcoming task due date."""
    if not task.assignee or not task.assignee.email:
        return False

    if not check_user_preferences(task.assignee, 'task_due_reminder'):
        return False

    context = {
        'task': task,
        'days_until_due': days_until_due,
        'assignee': task.assignee,
        'board': task.list.board,
        'task_url': f"{settings.FRONTEND_URL}/boards/{task.list.board.id}",
    }

    return EmailService.send_templated_email(
        template_prefix='emails/task_due_reminder',
        context=context,
        subject=f'⏰ Reminder: Task "{task.title}" is due in {days_until_due} days',
        to_email=task.assignee.email
    )


def send_task_overdue_notification(task):
    """Send email when a task is overdue."""
    if not task.assignee or not task.assignee.email:
        return False

    if not check_user_preferences(task.assignee, 'task_overdue'):
        return False

    context = {
        'task': task,
        'assignee': task.assignee,
        'board': task.list.board,
        'task_url': f"{settings.FRONTEND_URL}/boards/{task.list.board.id}",
    }

    return EmailService.send_templated_email(
        template_prefix='emails/task_overdue',
        context=context,
        subject=f'⚠️ Overdue: Task "{task.title}" is past due!',
        to_email=task.assignee.email
    )


def send_board_invitation_email(board, member, invitation_link=None):
    """Send email when someone is invited to a board."""
    if not member.user.email:
        return False

    if not check_user_preferences(member.user, 'board_invitation'):
        return False

    context = {
        'board': board,
        'member': member,
        'invitation_link': invitation_link or f"{settings.FRONTEND_URL}/boards/{board.id}",
        'role': member.get_role_display(),
    }

    return EmailService.send_templated_email(
        template_prefix='emails/board_invitation',
        context=context,
        subject=f'🎉 You\'ve been invited to join "{board.title}"',
        to_email=member.user.email
    )


def send_comment_notification(comment, mentioned_users=None):
    """Send email notification for new comment on task."""
    recipients = []

    # Notify task assignee
    if comment.task.assignee and comment.task.assignee != comment.author:
        if check_user_preferences(comment.task.assignee, 'new_comment'):
            recipients.append(comment.task.assignee)

    # Notify mentioned users
    if mentioned_users:
        for user in mentioned_users:
            if user != comment.author and user not in recipients:
                if check_user_preferences(user, 'new_comment'):
                    recipients.append(user)

    # Notify task creator
    if comment.task.created_by != comment.author and comment.task.created_by not in recipients:
        if check_user_preferences(comment.task.created_by, 'new_comment'):
            recipients.append(comment.task.created_by)

    if not recipients:
        return True

    context = {
        'comment': comment,
        'task': comment.task,
        'board': comment.task.list.board,
        'comment_url': f"{settings.FRONTEND_URL}/boards/{comment.task.list.board.id}",
    }

    subject = f'💬 New comment on "{comment.task.title}"'

    # Send to all recipients
    success = True
    for recipient in recipients:
        if recipient.email:
            result = EmailService.send_templated_email(
                template_prefix='emails/new_comment',
                context=context,
                subject=subject,
                to_email=recipient.email
            )
            if not result:
                success = False

    return success


def send_task_completed_notification(task):
    """Send email notification when a task is completed."""
    # Notify board members
    from apps.boards.models import BoardMember

    members = BoardMember.objects.filter(
        board=task.list.board,
        role__in=['owner', 'admin']
    ).select_related('user')

    context = {
        'task': task,
        'board': task.list.board,
        'completed_by': task.assignee or task.created_by,
        'task_url': f"{settings.FRONTEND_URL}/boards/{task.list.board.id}",
    }

    subject = f'✅ Task Completed: "{task.title}"'

    success = True
    for member in members:
        if member.user.email and member.user != (task.assignee or task.created_by):
            if check_user_preferences(member.user, 'task_completed'):
                result = EmailService.send_templated_email(
                    template_prefix='emails/task_completed',
                    context=context,
                    subject=subject,
                    to_email=member.user.email
                )
                if not result:
                    success = False

    return success
