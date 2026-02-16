import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.boards.models import Board, BoardMember
from django.contrib.auth import get_user_model

User = get_user_model()

# Get user
user = User.objects.first()
print(f"User: {user.email} (ID: {user.id})")

# Get board 3
board = Board.objects.filter(id=3).first()

if board:
    print(f"Board: {board.title} (ID: {board.id})")

    # Check if already member
    is_member = BoardMember.objects.filter(board=board, user=user).exists()
    print(f"Already member: {is_member}")

    if not is_member:
        # Add as member
        BoardMember.objects.create(board=board, user=user, role='member')
        print("✅ Added as board member!")
    else:
        print("✅ Already a member!")

    # Show all boards
    print("\n--- All Boards ---")
    for b in Board.objects.all():
        member = BoardMember.objects.filter(board=b, user=user).first()
        status = "✅ Member" if member else "❌ Not member"
        print(f"Board {b.id}: {b.title} - {status}")
else:
    print("❌ Board 3 not found!")
