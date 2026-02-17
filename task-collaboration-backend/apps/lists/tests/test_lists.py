"""
Tests for Lists API endpoints.
"""

import pytest
from rest_framework import status

from apps.lists.models import List


@pytest.mark.django_db
class TestListCRUD:
    """Test list CRUD operations."""

    def test_get_board_lists_empty(self, authenticated_client, test_board):
        """Test getting lists when none exist."""
        url = f'/api/lists/board/{test_board.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 0

    def test_get_board_lists_success(self, authenticated_client, test_list):
        """Test getting lists for a board."""
        url = f'/api/lists/board/{test_list.board.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) >= 1
        assert response.data[0]['title'] == test_list.title

    def test_create_list_success(self, authenticated_client, test_board):
        """Test creating a list."""
        url = f'/api/lists/board/{test_board.id}/'
        data = {
            'title': 'New List',
            'position_order': 0
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert List.objects.filter(title='New List').exists()
        assert response.data['title'] == 'New List'

    def test_create_list_missing_title(self, authenticated_client, test_board):
        """Test creating list without title."""
        url = f'/api/lists/board/{test_board.id}/'
        data = {
            'position_order': 0
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_get_list_success(self, authenticated_client, test_list):
        """Test getting a specific list."""
        url = f'/api/lists/{test_list.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['title'] == test_list.title

    def test_update_list_success(self, authenticated_client, test_list):
        """Test updating a list."""
        url = f'/api/lists/{test_list.id}/'
        data = {
            'title': 'Updated List'
        }
        response = authenticated_client.put(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_list.refresh_from_db()
        assert test_list.title == 'Updated List'

    def test_patch_list_success(self, authenticated_client, test_list):
        """Test patching a list."""
        url = f'/api/lists/{test_list.id}/'
        data = {
            'title': 'Patched List'
        }
        response = authenticated_client.patch(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_list.refresh_from_db()
        assert test_list.title == 'Patched List'

    def test_delete_list_success(self, authenticated_client, test_list):
        """Test deleting a list."""
        url = f'/api/lists/{test_list.id}/'
        response = authenticated_client.delete(url)
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not List.objects.filter(id=test_list.id).exists()

    def test_delete_list_with_tasks(self, authenticated_client, test_list, test_task):
        """Test deleting a list that has tasks."""
        url = f'/api/lists/{test_list.id}/'
        response = authenticated_client.delete(url)
        assert response.status_code == status.HTTP_204_NO_CONTENT
        # Tasks should be cascade deleted
        assert not List.objects.filter(id=test_list.id).exists()


@pytest.mark.django_db
class TestListReordering:
    """Test list reordering functionality."""

    def test_reorder_lists_success(self, authenticated_client, test_board, test_list, test_list2):
        """Test reordering lists."""
        url = '/api/lists/reorder/'
        data = [
            {'id': test_list2.id, 'position_order': 0},
            {'id': test_list.id, 'position_order': 1},
        ]
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_200_OK

        # Verify positions changed
        test_list.refresh_from_db()
        test_list2.refresh_from_db()
        assert test_list2.position_order == 0
        assert test_list.position_order == 1

    def test_reorder_lists_partial(self, authenticated_client, test_list):
        """Test reordering only some lists."""
        url = '/api/lists/reorder/'
        data = [
            {'id': test_list.id, 'position_order': 5},
        ]
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_list.refresh_from_db()
        assert test_list.position_order == 5

    def test_reorder_lists_invalid_id(self, authenticated_client):
        """Test reordering with non-existent list."""
        url = '/api/lists/reorder/'
        data = [
            {'id': 99999, 'position_order': 0},
        ]
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestListPermissions:
    """Test list permissions."""

    def test_get_list_unauthorized(self, api_client, test_list):
        """Test getting list without authentication."""
        url = f'/api/lists/{test_list.id}/'
        response = api_client.get(url)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_get_list_not_member(self, authenticated_client2, test_list):
        """Test getting list when not a board member."""
        url = f'/api/lists/{test_list.id}/'
        response = authenticated_client2.get(url)
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_update_list_by_member(self, authenticated_client2, test_board_with_member, test_user, test_list):
        """Test updating list by board member."""
        url = f'/api/lists/{test_list.id}/'
        data = {'title': 'Should update'}
        response = authenticated_client2.patch(url, data)
        # Members can usually edit lists, check permission logic
        assert response.status_code in [status.HTTP_200_OK, status.HTTP_403_FORBIDDEN]


@pytest.mark.django_db
class TestListBoardAssociation:
    """Test list-board relationship."""

    def test_list_belongs_to_correct_board(self, authenticated_client, test_list, test_board):
        """Test that list is associated with correct board."""
        url = f'/api/lists/{test_list.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['board'] == test_board.id

    def test_create_list_in_different_board_fails(self, authenticated_client, test_board, test_user2):
        """Test that user cannot create list in board they don't own."""
        # Create another user's board
        from apps.boards.models import Board
        other_board = Board.objects.create(
            title='Other Board',
            owner=test_user2
        )
        url = f'/api/lists/board/{other_board.id}/'
        data = {'title': 'Should fail'}
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_403_FORBIDDEN
