"""
ASGI config for Task Collaboration Platform.
"""

import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

# Initialize Django ASGI application FIRST
django_asgi_app = get_asgi_application()

# Import WebSocket routing AFTER Django is initialized
import apps.realtime.routing

# Import custom JWT middleware
from apps.realtime.middleware import JWTAuthMiddlewareStack

application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": JWTAuthMiddlewareStack(
        URLRouter(
            apps.realtime.routing.websocket_urlpatterns
        )
    ),
})
