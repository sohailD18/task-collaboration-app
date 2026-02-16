"""
Django script to delete specific users and all their data.
This will delete users and all their associated boards, lists, tasks, etc.
"""
import os
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.authentication.models import User
from apps.boards.models import Board, BoardMember, ActivityLog
from apps.lists.models import List
from apps.tasks.models import Task, Comment


def cleanup_users():
    """Delete specific users and all their data."""

    # Users to delete
    users_to_delete = [
        'sohailadoddamani2001@gmail.com',
        'sohailadoddamani2002@gmail.com'
    ]

    print("=" * 60)
    print("DATABASE CLEANUP SCRIPT")
    print("=" * 60)
    print()

    # Step 1: Find users
    print("Step 1: Finding users...")
    users = User.objects.filter(email__in=users_to_delete)

    if not users.exists():
        print("  [!] No users found with the specified emails.")
        print()
        return

    print(f"  [*] Found {users.count()} user(s):")
    for user in users:
        print(f"    - {user.email} (ID: {user.id}, Username: {user.username})")
    print()

    # Step 2: Show what will be deleted
    print("Step 2: Analyzing data to be deleted...")
    total_boards = 0
    total_lists = 0
    total_tasks = 0
    total_comments = 0
    total_activities = 0

    for user in users:
        # Count owned boards
        boards = Board.objects.filter(owner=user)
        total_boards += boards.count()

        # Count lists in those boards
        for board in boards:
            total_lists += List.objects.filter(board=board).count()
            # Count tasks in those lists
            for lst in List.objects.filter(board=board):
                total_tasks += Task.objects.filter(list=lst).count()
                # Count comments on those tasks
                for task in Task.objects.filter(list=lst):
                    total_comments += Comment.objects.filter(task=task).count()

        # Count activities created by user
        total_activities += ActivityLog.objects.filter(user=user).count()

    print(f"  [*] Summary of data to be deleted:")
    print(f"    - Users: {users.count()}")
    print(f"    - Boards (owned): {total_boards}")
    print(f"    - Lists: {total_lists}")
    print(f"    - Tasks: {total_tasks}")
    print(f"    - Comments: {total_comments}")
    print(f"    - Activities: {total_activities}")
    print()

    # Step 3: Confirm deletion
    print("Step 3: [!] WARNING - This action cannot be undone!")
    print("  The following will be PERMANENTLY DELETED:")
    for email in users_to_delete:
        print(f"    - {email}")
    print()
    response = input("  Type 'DELETE' to confirm: ")

    if response != 'DELETE':
        print("  [!] Deletion cancelled.")
        print()
        return

    print()
    print("Step 4: Deleting users and all associated data...")

    try:
        # Delete users (CASCADE will handle related data)
        count = users.delete()[0]
        print(f"  [OK] Successfully deleted {count} object(s)")
        print()
        print("=" * 60)
        print("[OK] DATABASE CLEANUP COMPLETED")
        print("=" * 60)

    except Exception as e:
        print(f"  [ERROR] Error during deletion: {e}")
        print()


if __name__ == '__main__':
    cleanup_users()
