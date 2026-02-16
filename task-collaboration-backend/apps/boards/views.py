from rest_framework import status, generics, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, OpenApiParameter
from .models import Board, BoardMember, ActivityLog
from .serializers import (
    BoardSerializer,
    BoardDetailSerializer,
    BoardCreateSerializer,
    BoardMemberSerializer,
    ActivityLogSerializer,
)
from .permissions import IsBoardOwner, IsBoardOwnerOrAdmin, IsBoardMember
from .filters import BoardFilter
from apps.core.email_service import send_board_invitation_email


class BoardListCreateView(generics.ListCreateAPIView):
    """
    API endpoint for listing and creating boards.
    """
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = BoardFilter
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'updated_at', 'title']
    ordering = ['-created_at']

    def get_queryset(self):
        # Return boards where user is a member
        return Board.objects.filter(
            members__user=self.request.user
        ).distinct()

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return BoardCreateSerializer
        return BoardSerializer

    @extend_schema(
        tags=['Boards'],
        summary="List user boards",
        description="Get all boards where the user is a member"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Boards'],
        summary="Create a new board",
        description="Create a new board and become its owner"
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class BoardDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    API endpoint for retrieving, updating and deleting a specific board.
    """
    queryset = Board.objects.all()
    permission_classes = [IsAuthenticated, IsBoardMember]
    lookup_field = 'id'

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return BoardDetailSerializer
        return BoardSerializer

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated(), IsBoardOwnerOrAdmin()]
        return [IsAuthenticated(), IsBoardMember()]

    @extend_schema(
        tags=['Boards'],
        summary="Get board details",
        description="Get detailed information about a specific board including members and lists"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Boards'],
        summary="Update board",
        description="Update board details (owner/admin only)"
    )
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(
        tags=['Boards'],
        summary="Partially update board",
        description="Partially update board details (owner/admin only)"
    )
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)

    @extend_schema(
        tags=['Boards'],
        summary="Delete board",
        description="Delete a board (owner only)"
    )
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)


class BoardMemberListView(generics.ListCreateAPIView):
    """
    API endpoint for listing and adding board members.
    """
    serializer_class = BoardMemberSerializer
    permission_classes = [IsAuthenticated, IsBoardOwnerOrAdmin]

    def get_queryset(self):
        board_id = self.kwargs['board_id']
        return BoardMember.objects.filter(board_id=board_id)

    @extend_schema(
        tags=['Boards'],
        summary="List board members",
        description="Get all members of a specific board"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Boards'],
        summary="Add board member",
        description="Add a new member to the board (owner/admin only)"
    )
    def post(self, request, *args, **kwargs):
        board_id = self.kwargs['board_id']
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Check if user is already a member
        if BoardMember.objects.filter(
            board_id=board_id,
            user_id=serializer.validated_data['user_id']
        ).exists():
            return Response(
                {'detail': 'User is already a member of this board.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create member
        serializer.save(board_id=board_id)

        # Log activity
        board = Board.objects.get(id=board_id)
        ActivityLog.objects.create(
            board=board,
            user=request.user,
            action_type='member_added',
            entity_type='member',
            entity_id=serializer.instance.id,
            new_value={'user_id': serializer.validated_data['user_id']}
        )

        # Send invitation email
        send_board_invitation_email(board, serializer.instance)

        return Response(serializer.data, status=status.HTTP_201_CREATED)


class BoardMemberDetailView(generics.DestroyAPIView):
    """
    API endpoint for removing board members.
    """
    queryset = BoardMember.objects.all()
    permission_classes = [IsAuthenticated, IsBoardOwnerOrAdmin]
    lookup_field = 'id'

    @extend_schema(
        tags=['Boards'],
        summary="Remove board member",
        description="Remove a member from the board (owner/admin only)"
    )
    def delete(self, request, *args, **kwargs):
        member = self.get_object()

        # Prevent removing the owner
        if member.role == 'owner':
            return Response(
                {'detail': 'Cannot remove the board owner.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Log activity before deletion
        board = member.board
        ActivityLog.objects.create(
            board=board,
            user=request.user,
            action_type='member_removed',
            entity_type='member',
            entity_id=member.id,
            old_value={'user_id': member.user_id}
        )

        return super().delete(request, *args, **kwargs)


class BoardActivityListView(generics.ListAPIView):
    """
    API endpoint for listing board activities.
    """
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated, IsBoardMember]

    def get_queryset(self):
        board_id = self.kwargs['board_id']
        return ActivityLog.objects.filter(board_id=board_id)

    @extend_schema(
        tags=['Boards'],
        summary="Get board activity log",
        description="Get all activities on a board"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)
