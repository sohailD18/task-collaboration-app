from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Board, BoardMember, ActivityLog
from apps.authentication.serializers import UserSerializer

User = get_user_model()


class BoardMemberSerializer(serializers.ModelSerializer):
    """Serializer for BoardMember model."""
    user = UserSerializer(read_only=True)
    full_name = serializers.CharField(source='user.full_name', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = BoardMember
        fields = ['id', 'user_id', 'user', 'email', 'full_name', 'role', 'joined_at']
        read_only_fields = ['id', 'joined_at']
        extra_kwargs = {
            'user_id': {'write_only': False}  # Allow user_id in responses for frontend matching
        }


class ActivityLogSerializer(serializers.ModelSerializer):
    """Serializer for ActivityLog model."""
    user_email = serializers.CharField(source='user.email', read_only=True)
    user_full_name = serializers.CharField(source='user.full_name', read_only=True)

    class Meta:
        model = ActivityLog
        fields = ['id', 'action_type', 'entity_type', 'entity_id',
                  'old_value', 'new_value', 'user_email', 'user_full_name', 'created_at']
        read_only_fields = ['id', 'created_at']


class BoardSerializer(serializers.ModelSerializer):
    """Serializer for Board model with basic info."""
    owner = UserSerializer(read_only=True)
    owner_id = serializers.IntegerField(write_only=True)
    member_count = serializers.SerializerMethodField()
    lists_count = serializers.SerializerMethodField()

    class Meta:
        model = Board
        fields = ['id', 'title', 'description', 'owner', 'owner_id',
                  'background_color', 'is_public', 'member_count', 'lists_count',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_member_count(self, obj: Board) -> int:
        return obj.members.count()

    def get_lists_count(self, obj: Board) -> int:
        return obj.lists.count()


class BoardDetailSerializer(BoardSerializer):
    """
    Detailed serializer for Board model with members and lists.
    """
    members = BoardMemberSerializer(many=True, read_only=True)
    recent_activities = serializers.SerializerMethodField()

    class Meta(BoardSerializer.Meta):
        fields = BoardSerializer.Meta.fields + ['members', 'recent_activities']

    def get_recent_activities(self, obj: Board) -> list:
        # Return last 20 activities
        activities = obj.activities.all()[:20]
        return ActivityLogSerializer(activities, many=True).data


class BoardCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating a new board."""
    class Meta:
        model = Board
        fields = ['title', 'description', 'background_color', 'is_public']

    def create(self, validated_data):
        # Set the current user as owner
        validated_data['owner'] = self.context['request'].user
        board = Board.objects.create(**validated_data)

        # Automatically add the owner as a board member with 'owner' role
        BoardMember.objects.create(
            board=board,
            user=board.owner,
            role='owner'
        )

        # Log activity
        ActivityLog.objects.create(
            board=board,
            user=board.owner,
            action_type='board_created',
            entity_type='board',
            entity_id=board.id,
            new_value={'title': board.title}
        )

        return board
