from channels.auth import AuthMiddlewareStack
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.db import close_old_connections
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError


@database_sync_to_async
def get_user_from_jwt(token):
    """Get user from JWT token."""
    try:
        User = get_user_model()
        jwt_auth = JWTAuthentication()

        # Validate token and get user
        validated_token = jwt_auth.get_validated_token(token)
        user = jwt_auth.get_user(validated_token)

        return user
    except (InvalidToken, TokenError):
        return None


class JWTAuthMiddleware:
    """Middleware to authenticate WebSocket connections using JWT."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        # Get token from query string
        query_string = scope.get('query_string', b'').decode()
        token = None

        if 'token=' in query_string:
            # Extract token from query string
            token = query_string.split('token=')[1].split('&')[0]

        if token:
            # Authenticate user from token
            user = await get_user_from_jwt(token)

            if user:
                # Add user to scope
                scope['user'] = user
            else:
                # Invalid token, use AnonymousUser
                from django.contrib.auth.models import AnonymousUser
                scope['user'] = AnonymousUser()
        else:
            # No token provided
            from django.contrib.auth.models import AnonymousUser
            scope['user'] = AnonymousUser()

        # Close old connections
        close_old_connections()

        # Call inner app
        return await self.app(scope, receive, send)


def JWTAuthMiddlewareStack(app):
    """Helper function to wrap app with JWT auth middleware."""
    return JWTAuthMiddleware(AuthMiddlewareStack(app))
