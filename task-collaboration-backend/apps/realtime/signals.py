from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
import json


@receiver(post_save, sender='tasks.Task')
def task_created_or_updated(sender, instance, created, **kwargs):
    """
    Send WebSocket notification when a task is created or updated.
    """
    channel_layer = get_channel_layer()
    board_id = instance.list.board_id

    event_type = 'task.created' if created else 'task.updated'

    # Serialize task data
    from apps.tasks.serializers import TaskSerializer
    task_data = TaskSerializer(instance).data

    # Send to board group
    async_to_sync(channel_layer.group_send)(
        f'board_{board_id}',
        {
            'type': 'broadcast_update',
            'event_type': event_type,
            'payload': {
                'task': task_data,
                'list_id': instance.list_id
            }
        }
    )


@receiver(post_delete, sender='tasks.Task')
def task_deleted(sender, instance, **kwargs):
    """
    Send WebSocket notification when a task is deleted.
    """
    channel_layer = get_channel_layer()
    board_id = instance.list.board_id

    async_to_sync(channel_layer.group_send)(
        f'board_{board_id}',
        {
            'type': 'broadcast_update',
            'event_type': 'task.deleted',
            'payload': {
                'task_id': instance.id,
                'list_id': instance.list_id
            }
        }
    )


@receiver(post_save, sender='lists.List')
def list_created_or_updated(sender, instance, created, **kwargs):
    """
    Send WebSocket notification when a list is created or updated.
    """
    channel_layer = get_channel_layer()
    board_id = instance.board_id

    event_type = 'list.created' if created else 'list.updated'

    from apps.lists.serializers import ListSerializer
    list_data = ListSerializer(instance).data

    async_to_sync(channel_layer.group_send)(
        f'board_{board_id}',
        {
            'type': 'broadcast_update',
            'event_type': event_type,
            'payload': {
                'list': list_data
            }
        }
    )


@receiver(post_delete, sender='lists.List')
def list_deleted(sender, instance, **kwargs):
    """
    Send WebSocket notification when a list is deleted.
    """
    channel_layer = get_channel_layer()
    board_id = instance.board_id

    async_to_sync(channel_layer.group_send)(
        f'board_{board_id}',
        {
            'type': 'broadcast_update',
            'event_type': 'list.deleted',
            'payload': {
                'list_id': instance.id
            }
        }
    )
