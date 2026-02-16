from rest_framework import permissions
from .models import Board, BoardMember


class IsBoardMember(permissions.BasePermission):
    """
    Permission to check if user is a member of the board.
    """

    def has_permission(self, request, view):
        # Allow authenticated users to proceed
        # Actual board membership check happens in has_object_permission
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        # Get the board object
        board = None
        if isinstance(obj, Board):
            board = obj
        elif hasattr(obj, 'board'):
            board = obj.board
        elif hasattr(obj, 'list'):
            # Handle Task objects which have list -> board
            board = obj.list.board

        if not board:
            return False

        # Check if user is a member of the board
        return board.members.filter(user=request.user).exists()


class IsBoardOwnerOrAdmin(permissions.BasePermission):
    """
    Permission to check if user is owner or admin of the board.
    """

    def has_permission(self, request, view):
        # Allow authenticated users to proceed
        # Actual board ownership/admin check happens in has_object_permission
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        import logging
        logger = logging.getLogger(__name__)

        logger.warning(f"IsBoardOwnerOrAdmin check - User: {request.user.email if request.user.is_authenticated else 'Not authenticated'}, User ID: {request.user.id if request.user.is_authenticated else 'N/A'}")

        if not request.user.is_authenticated:
            logger.warning("Permission denied: User not authenticated")
            return False

        # Get the board object
        board = None
        if isinstance(obj, Board):
            board = obj
        elif hasattr(obj, 'board'):
            board = obj.board
        elif hasattr(obj, 'list'):
            # Handle Task objects which have list -> board
            board = obj.list.board

        if not board:
            logger.warning("Permission denied: Board not found")
            return False

        logger.warning(f"Board ID: {board.id}, Board title: {board.title}")

        # Check if user is owner or admin
        member = board.members.filter(user=request.user).first()
        logger.warning(f"BoardMember query result: {member}")
        if member:
            logger.warning(f"Member role: {member.role}, Role check (owner/admin): {member.role in ['owner', 'admin']}")
        else:
            logger.warning(f"No member found for user {request.user.email} in board {board.id}")

        return member and member.role in ['owner', 'admin']


class IsBoardOwner(permissions.BasePermission):
    """
    Permission to check if user is the owner of the board.
    """

    def has_object_permission(self, request, view, obj):
        if isinstance(obj, Board):
            return obj.owner == request.user
        return False
