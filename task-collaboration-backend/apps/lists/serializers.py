from rest_framework import serializers
from .models import List
from apps.boards.models import Board


class ListSerializer(serializers.ModelSerializer):
    """Serializer for List model."""
    board = serializers.IntegerField(source='board.id', read_only=True)
    tasks_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = List
        fields = ['id', 'board', 'title', 'position_order', 'tasks_count',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class ListCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating a new list."""
    board_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = List
        fields = ['title', 'board_id', 'position_order']

    def validate_board_id(self, value):
        # Verify board exists and user is a member
        try:
            board = Board.objects.get(id=value)
            if not board.members.filter(user=self.context['request'].user).exists():
                raise serializers.ValidationError("You are not a member of this board.")
            return value
        except Board.DoesNotExist:
            raise serializers.ValidationError("Board not found.")

    def create(self, validated_data):
        # If position_order is not provided, place it at the end
        if 'position_order' not in validated_data or validated_data['position_order'] == 0:
            last_list = List.objects.filter(
                board_id=validated_data['board_id']
            ).order_by('-position_order').first()
            validated_data['position_order'] = (last_list.position_order + 1) if last_list else 0

        return List.objects.create(**validated_data)


class ListReorderSerializer(serializers.Serializer):
    """Serializer for reordering lists."""
    list_orders = serializers.ListField(
        child=serializers.DictField(),
        help_text="List of dictionaries with 'id' and 'position_order' keys"
    )

    def validate_list_orders(self, value):
        if not value:
            raise serializers.ValidationError("List orders cannot be empty.")

        # Validate each item has 'id' and 'position_order'
        for item in value:
            if 'id' not in item or 'position_order' not in item:
                raise serializers.ValidationError(
                    "Each item must have 'id' and 'position_order' keys."
                )
        return value
