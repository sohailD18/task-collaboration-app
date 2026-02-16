from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from apps.tasks.models import Task
from apps.core.email_service import send_task_due_date_reminder, send_task_overdue_notification


class Command(BaseCommand):
    help = 'Send email reminders for tasks due soon or overdue'

    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=1,
            help='Send reminders for tasks due in X days (default: 1)',
        )
        parser.add_argument(
            '--check-overdue',
            action='store_true',
            help='Also send notifications for overdue tasks',
        )

    def handle(self, *args, **options):
        days = options['days']
        check_overdue = options.get('check_overdue', False)

        self.stdout.write(f"Checking for tasks due in {days} day(s)...")

        # Find tasks due in X days
        due_date_start = timezone.now().date()
        due_date_end = due_date_start + timedelta(days=days+1)

        tasks_due_soon = Task.objects.filter(
            due_date__date__range=[due_date_start, due_date_end],
            is_completed=False,
            assignee__isnull=False
        ).select_related('assignee', 'list__board').distinct()

        count = 0
        for task in tasks_due_soon:
            if task.assignee and task.assignee.email:
                days_until_due = (task.due_date.date() - timezone.now().date()).days
                if send_task_due_date_reminder(task, days_until_due):
                    count += 1
                    self.stdout.write(
                        self.style.SUCCESS(f"Reminder sent for: {task.title} (due in {days_until_due} days)")
                    )

        self.stdout.write(
            self.style.SUCCESS(f"Sent {count} due date reminders")
        )

        if check_overdue:
            self.stdout.write("\nChecking for overdue tasks...")

            # Find overdue tasks
            overdue_tasks = Task.objects.filter(
                due_date__lt=timezone.now(),
                is_completed=False,
                assignee__isnull=False
            ).select_related('assignee', 'list__board').distinct()

            overdue_count = 0
            for task in overdue_tasks:
                if task.assignee and task.assignee.email:
                    if send_task_overdue_notification(task):
                        overdue_count += 1
                        self.stdout.write(
                            self.style.WARNING(f"Overdue notification sent for: {task.title}")
                        )

            self.stdout.write(
                self.style.WARNING(f"Sent {overdue_count} overdue notifications")
            )
