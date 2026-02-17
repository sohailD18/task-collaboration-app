"""
Pytest configuration and shared fixtures for Task Collaboration Platform.
"""

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.boards.models import Board, BoardMember, ActivityLog
from apps.lists.models import List
from apps.tasks.models import Task, Label, Comment

User = get_user_model()


@pytest.fixture
def api_client():
    """Return an API client instance."""
    return APIClient()


@pytest.fixture
def test_user(db):
    """Create and return a test user."""
    user = User.objects.create_user(
        email='testuser@example.com',
        username='testuser',
        password='testpass123',
        first_name='Test',
        last_name='User'
    )
    return user


@pytest.fixture
def test_user2(db):
    """Create and return a second test user."""
    user = User.objects.create_user(
        email='testuser2@example.com',
        username='testuser2',
        password='testpass123',
        first_name='Test',
        last_name='User2'
    )
    return user


@pytest.fixture
def authenticated_client(api_client, test_user):
    """Return an authenticated API client."""
    refresh = RefreshToken.for_user(test_user)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')
    api_client.force_authenticate(user=test_user)
    return api_client


@pytest.fixture
def authenticated_client2(api_client, test_user2):
    """Return an authenticated API client for second user."""
    refresh = RefreshToken.for_user(test_user2)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')
    api_client.force_authenticate(user=test_user2)
    return api_client


@pytest.fixture
def test_board(test_user):
    """Create and return a test board."""
    board = Board.objects.create(
        title='Test Board',
        description='A test board',
        owner=test_user,
        background_color='#ffffff'
    )
    return board


@pytest.fixture
def test_board_with_member(test_board, test_user2):
    """Create a board with an additional member."""
    BoardMember.objects.create(
        board=test_board,
        user=test_user2,
        role='member'
    )
    return test_board


@pytest.fixture
def test_list(test_board, test_user):
    """Create and return a test list."""
    list_obj = List.objects.create(
        board=test_board,
        title='To Do',
        position_order=0,
        created_by=test_user
    )
    return list_obj


@pytest.fixture
def test_list2(test_board, test_user):
    """Create and return a second test list."""
    list_obj = List.objects.create(
        board=test_board,
        title='In Progress',
        position_order=1,
        created_by=test_user
    )
    return list_obj


@pytest.fixture
def test_task(test_list, test_user):
    """Create and return a test task."""
    task = Task.objects.create(
        list=test_list,
        title='Test Task',
        description='A test task',
        assignee=test_user,
        priority='medium',
        created_by=test_user
    )
    return task


@pytest.fixture
def test_task_with_label(test_task):
    """Create a task with a label."""
    label = Label.objects.create(
        task=test_task,
        name='Bug',
        color='#ff0000'
    )
    return test_task


@pytest.fixture
def test_comment(test_task, test_user):
    """Create and return a test comment."""
    comment = Comment.objects.create(
        task=test_task,
        author=test_user,
        content='This is a test comment'
    )
    return comment


@pytest.fixture
def auth_tokens(test_user):
    """Return access and refresh tokens for a user."""
    refresh = RefreshToken.for_user(test_user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


@pytest.fixture
def multiple_boards(test_user):
    """Create multiple boards for pagination testing."""
    boards = []
    for i in range(5):
        board = Board.objects.create(
            title=f'Test Board {i}',
            description=f'Description {i}',
            owner=test_user,
            background_color='#ffffff'
        )
        boards.append(board)
    return boards


@pytest.fixture
def multiple_tasks(test_list, test_user):
    """Create multiple tasks for pagination testing."""
    tasks = []
    for i in range(10):
        task = Task.objects.create(
            list=test_list,
            title=f'Task {i}',
            description=f'Description {i}',
            assignee=test_user,
            priority='medium',
            created_by=test_user
        )
        tasks.append(task)
    return tasks
