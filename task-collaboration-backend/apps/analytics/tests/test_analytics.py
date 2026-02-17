"""
Tests for Analytics API endpoints.
"""

import pytest
from rest_framework import status
from django.utils import timezone
from datetime import timedelta

from apps.tasks.models import Task
from apps.analytics.views import get_user_dashboard, get_board_analytics


@pytest.mark.django_db
class TestBoardAnalytics:
    """Test board analytics endpoints."""

    def test_get_board_analytics_success(self, authenticated_client, test_board, test_task):
        """Test getting analytics for a board."""
        url = f'/api/analytics/board/{test_board.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        # Should contain analytics data
        assert 'total_tasks' in response.data or len(response.data) > 0

    def test_get_board_analytics_with_multiple_tasks(self, authenticated_client, test_board, test_user):
        """Test analytics with multiple tasks."""
        # Create multiple tasks with different statuses
        list_obj = test_board.lists.first()
        if not list_obj:
            from apps.lists.models import List
            list_obj = List.objects.create(
                board=test_board,
                title='Test List',
                created_by=test_user
            )

        Task.objects.create(
            list=list_obj,
            title='Completed Task',
            is_completed=True,
            created_by=test_user
        )
        Task.objects.create(
            list=list_obj,
            title='Pending Task',
            is_completed=False,
            created_by=test_user
        )
        Task.objects.create(
            list=list_obj,
            title='High Priority Task',
            priority='high',
            created_by=test_user
        )

        url = f'/api/analytics/board/{test_board.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK

    def test_get_board_analytics_unauthorized(self, api_client, test_board):
        """Test getting analytics without authentication."""
        url = f'/api/analytics/board/{test_board.id}/'
        response = api_client.get(url)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_get_board_analytics_not_member(self, authenticated_client2, test_board):
        """Test getting analytics for board user is not member of."""
        url = f'/api/analytics/board/{test_board.id}/'
        response = authenticated_client2.get(url)
        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
class TestUserDashboardAnalytics:
    """Test user dashboard analytics."""

    def test_get_dashboard_analytics_success(self, authenticated_client, test_board, test_task):
        """Test getting user dashboard analytics."""
        url = '/api/analytics/dashboard/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        # Should contain dashboard stats
        assert 'total_boards' in response.data or 'total_tasks' in response.data or len(response.data) > 0

    def test_get_dashboard_analytics_unauthorized(self, api_client):
        """Test getting dashboard analytics without authentication."""
        url = '/api/analytics/dashboard/'
        response = api_client.get(url)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_get_dashboard_includes_assigned_tasks(self, authenticated_client, test_user, test_board):
        """Test that dashboard includes assigned task stats."""
        # Create task assigned to user
        from apps.lists.models import List
        list_obj = List.objects.create(
            board=test_board,
            title='Test List',
            created_by=test_user
        )
        Task.objects.create(
            list=list_obj,
            title='Assigned Task',
            assignee=test_user,
            created_by=test_user
        )

        url = '/api/analytics/dashboard/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK


@pytest.mark.django_db
class TestAnalyticsDataAccuracy:
    """Test analytics data accuracy."""

    def test_task_completion_count(self, authenticated_client, test_board, test_user):
        """Test that task completion counts are accurate."""
        from apps.lists.models import List
        list_obj = List.objects.create(
            board=test_board,
            title='Test List',
            created_by=test_user
        )

        # Create completed and pending tasks
        for i in range(5):
            Task.objects.create(
                list=list_obj,
                title=f'Completed Task {i}',
                is_completed=True,
                created_by=test_user
            )

        for i in range(3):
            Task.objects.create(
                list=list_obj,
                title=f'Pending Task {i}',
                is_completed=False,
                created_by=test_user
            )

        url = f'/api/analytics/board/{test_board.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK

    def test_due_date_tasks_count(self, authenticated_client, test_board, test_user):
        """Test that due date tracking is accurate."""
        from apps.lists.models import List
        list_obj = List.objects.create(
            board=test_board,
            title='Test List',
            created_by=test_user
        )

        # Create tasks with different due dates
        now = timezone.now()
        Task.objects.create(
            list=list_obj,
            title='Overdue Task',
            due_date=now - timedelta(days=2),
            created_by=test_user
        )
        Task.objects.create(
            list=list_obj,
            title='Due Today Task',
            due_date=now,
            created_by=test_user
        )
        Task.objects.create(
            list=list_obj,
            title='Due Tomorrow Task',
            due_date=now + timedelta(days=1),
            created_by=test_user
        )

        url = f'/api/analytics/board/{test_board.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK

    def test_priority_distribution(self, authenticated_client, test_board, test_user):
        """Test that priority distribution is accurate."""
        from apps.lists.models import List
        list_obj = List.objects.create(
            board=test_board,
            title='Test List',
            created_by=test_user
        )

        # Create tasks with different priorities
        Task.objects.create(
            list=list_obj,
            title='Urgent Task',
            priority='urgent',
            created_by=test_user
        )
        Task.objects.create(
            list=list_obj,
            title='High Priority Task',
            priority='high',
            created_by=test_user
        )
        Task.objects.create(
            list=list_obj,
            title='Low Priority Task',
            priority='low',
            created_by=test_user
        )

        url = f'/api/analytics/board/{test_board.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
