import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import Notification


class BoardConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for real-time board updates.
    Handles real-time synchronization of boards, lists, and tasks.
    """

    async def connect(self):
        """Handle WebSocket connection."""
        self.board_id = self.scope['url_route']['kwargs']['board_id']
        self.room_group_name = f'board_{self.board_id}'

        # Check if user is a member of the board
        is_member = await self.is_board_member()
        if not is_member:
            await self.close()
            return

        # Join board group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

        # Send welcome message
        await self.send(text_data=json.dumps({
            'type': 'connection',
            'message': 'Connected to board',
            'board_id': self.board_id
        }))

    async def disconnect(self, close_code):
        """Handle WebSocket disconnection."""
        # Leave board group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        """
        Receive message from WebSocket.
        Handle incoming messages from clients.
        """
        try:
            data = json.loads(text_data)

            # Broadcast to all clients in the board group
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'broadcast_update',
                    'event_type': data.get('event_type'),
                    'payload': data.get('payload', {}),
                    'user_id': self.scope['user'].id if self.scope['user'].is_authenticated else None,
                }
            )
        except json.JSONDecodeError:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Invalid JSON format'
            }))

    async def broadcast_update(self, event):
        """
        Broadcast update to all connected clients.
        """
        await self.send(text_data=json.dumps({
            'event_type': event['event_type'],
            'payload': event['payload'],
            'user_id': event['user_id'],
        }))

    @database_sync_to_async
    def is_board_member(self):
        """Check if user is a member of the board."""
        if not self.scope['user'].is_authenticated:
            return False

        from apps.boards.models import BoardMember
        return BoardMember.objects.filter(
            board_id=self.board_id,
            user=self.scope['user']
        ).exists()
