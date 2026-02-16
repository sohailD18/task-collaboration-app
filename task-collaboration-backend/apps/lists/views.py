from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from django.db import transaction
from .models import List
from .serializers import ListSerializer, ListCreateSerializer, ListReorderSerializer
from apps.boards.models import Board, ActivityLog
from apps.boards.permissions import IsBoardOwnerOrAdmin, IsBoardMember


class BoardListsView(generics.ListCreateAPIView):
    """
    API endpoint for listing and creating lists in a board.
    """
    permission_classes = [IsAuthenticated, IsBoardMember]

    def get_queryset(self):
        board_id = self.kwargs['board_id']
        return List.objects.filter(board_id=board_id)

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ListCreateSerializer
        return ListSerializer

    @extend_schema(
        tags=['Lists'],
        summary="Get board lists",
        description="Get all lists in a specific board"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Lists'],
        summary="Create a new list",
        description="Create a new list in a board"
    )
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        list_obj = serializer.save()

        # Log activity
        board = Board.objects.get(id=serializer.validated_data['board_id'])
        ActivityLog.objects.create(
            board=board,
            user=request.user,
            action_type='list_created',
            entity_type='list',
            entity_id=list_obj.id,
            new_value={'title': list_obj.title}
        )

        return Response(ListSerializer(list_obj).data, status=status.HTTP_201_CREATED)


class ListDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    API endpoint for retrieving, updating and deleting a specific list.
    """
    queryset = List.objects.all()
    serializer_class = ListSerializer
    permission_classes = [IsAuthenticated, IsBoardMember]
    lookup_field = 'id'

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated(), IsBoardOwnerOrAdmin()]
        return [IsAuthenticated(), IsBoardMember()]

    @extend_schema(
        tags=['Lists'],
        summary="Get list details",
        description="Get details of a specific list"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Lists'],
        summary="Update list",
        description="Update list details (owner/admin only)"
    )
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(
        tags=['Lists'],
        summary="Partially update list",
        description="Partially update list details (owner/admin only)"
    )
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)

    @extend_schema(
        tags=['Lists'],
        summary="Delete list",
        description="Delete a list (owner/admin only)"
    )
    def delete(self, request, *args, **kwargs):
        import logging
        logger = logging.getLogger(__name__)

        logger.warning(f"DELETE request - User: {request.user.email if request.user.is_authenticated else 'Not authenticated'}, User ID: {request.user.id if request.user.is_authenticated else 'N/A'}")
        logger.warning(f"Auth header: {request.META.get('HTTP_AUTHORIZATION', 'None')}")

        list_obj = self.get_object()
        board = list_obj.board

        logger.warning(f"List to delete: {list_obj.id}, Board: {board.id}")

        # Log activity before deletion
        ActivityLog.objects.create(
            board=board,
            user=request.user,
            action_type='list_deleted',
            entity_type='list',
            entity_id=list_obj.id,
            old_value={'title': list_obj.title}
        )

        return super().delete(request, *args, **kwargs)


@extend_schema(
    tags=['Lists'],
    summary="Reorder lists",
    description="Reorder lists in a board (owner/admin only)"
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsBoardOwnerOrAdmin])
def reorder_lists(request, board_id):
    """
    Reorder lists in a board.
    Expected payload: {"list_orders": [{"id": 1, "position_order": 0}, ...]}
    """
    # Verify board exists
    try:
        board = Board.objects.get(id=board_id)
    except Board.DoesNotExist:
        return Response(
            {'detail': 'Board not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = ListReorderSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        with transaction.atomic():
            for item in serializer.validated_data['list_orders']:
                list_obj = List.objects.get(id=item['id'], board_id=board_id)
                old_position = list_obj.position_order
                list_obj.position_order = item['position_order']
                list_obj.save()

                # Log activity for each moved list
                ActivityLog.objects.create(
                    board=board,
                    user=request.user,
                    action_type='list_reordered',
                    entity_type='list',
                    entity_id=list_obj.id,
                    old_value={'position_order': old_position},
                    new_value={'position_order': item['position_order']}
                )

        return Response({'detail': 'Lists reordered successfully.'}, status=status.HTTP_200_OK)

    except List.DoesNotExist:
        return Response(
            {'detail': 'One or more lists not found.'},
            status=status.HTTP_404_NOT_FOUND
        )
