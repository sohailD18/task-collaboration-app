from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_spectacular.utils import extend_schema, OpenApiParameter
from django.db.models import Q
from .models import User
from .serializers import (
    UserSerializer,
    UserRegistrationSerializer,
    CustomTokenObtainPairSerializer
)


class UserRegistrationView(generics.CreateAPIView):
    """
    API endpoint for user registration.
    Creates a new user account and returns JWT tokens.
    """
    queryset = User.objects.all()
    permission_classes = [AllowAny]
    serializer_class = UserRegistrationSerializer

    @extend_schema(
        tags=['Authentication'],
        summary="Register a new user",
        description="Create a new user account and receive JWT tokens",
        responses={201: UserSerializer}
    )
    def post(self, request, *args, **kwargs):
        import logging
        logger = logging.getLogger(__name__)

        logger.info(f"Registration attempt with data: {request.data}")

        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            logger.error(f"Validation errors: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user = serializer.save()

        # Generate tokens for the new user
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(user)

        return Response({
            'user': UserSerializer(user).data,
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }, status=status.HTTP_201_CREATED)


class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Custom login endpoint that returns user data along with tokens.
    """
    serializer_class = CustomTokenObtainPairSerializer

    @extend_schema(
        tags=['Authentication'],
        summary="Login user",
        description="Authenticate user and receive JWT tokens with user data"
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class UserProfileView(generics.RetrieveUpdateAPIView):
    """
    API endpoint for retrieving and updating user profile.
    """
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    @extend_schema(
        tags=['Authentication'],
        summary="Get user profile",
        description="Retrieve current authenticated user's profile"
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=['Authentication'],
        summary="Update user profile",
        description="Update current authenticated user's profile"
    )
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(
        tags=['Authentication'],
        summary="Partial update user profile",
        description="Partially update current authenticated user's profile"
    )
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)


class UserSearchView(generics.ListAPIView):
    """
    Search users by email, full_name, or ID.
    Excludes current user from results.
    """
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        query = self.request.query_params.get('q', '')
        current_user = self.request.user

        # Exclude current user
        queryset = User.objects.exclude(id=current_user.id)

        if query:
            # Try to search by ID first (exact match if query is numeric)
            if query.isdigit():
                queryset = queryset.filter(
                    Q(id=int(query)) |
                    Q(email__icontains=query) |
                    Q(first_name__icontains=query) |
                    Q(last_name__icontains=query) |
                    Q(username__icontains=query)
                )
            else:
                # Search by email, first_name, last_name, or username (case-insensitive)
                queryset = queryset.filter(
                    Q(email__icontains=query) |
                    Q(first_name__icontains=query) |
                    Q(last_name__icontains=query) |
                    Q(username__icontains=query)
                )

        return queryset[:10]  # Limit to 10 results for performance

    @extend_schema(
        tags=['Authentication'],
        summary="Search users",
        description="Search users by ID, email, username, or full name. Excludes current user from results.",
        parameters=[
            OpenApiParameter(
                name='q',
                description='Search query (ID, email, username, or full name)',
                required=False,
                type=str
            )
        ],
        responses={200: UserSerializer(many=True)}
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


@extend_schema(
    tags=['Authentication'],
    summary="Logout user",
    description="Logout user by blacklisting the refresh token (requires token blacklisting app)"
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """
    Logout endpoint. In a production setup, this should blacklist the refresh token.
    For now, the client should simply discard the tokens.
    """
    # Note: For proper token blacklisting, add 'rest_framework_simplejwt.token_blacklist' to INSTALLED_APPS
    return Response({'message': 'Successfully logged out'}, status=status.HTTP_200_OK)
