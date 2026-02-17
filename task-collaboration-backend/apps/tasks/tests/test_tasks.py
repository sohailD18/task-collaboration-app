"""
Tests for Tasks API endpoints.
"""

import pytest
from rest_framework import status
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.tasks.models import Task, Label, Comment, TaskDependency


@pytest.mark.django_db
class TestTaskCRUD:
    """Test task CRUD operations."""

    def test_list_tasks_success(self, authenticated_client, test_task):
        """Test listing tasks."""
        url = f'/api/tasks/list/{test_task.list.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) >= 1

    def test_create_task_success(self, authenticated_client, test_list):
        """Test creating a task."""
        url = f'/api/tasks/list/{test_list.id}/'
        data = {
            'title': 'New Task',
            'description': 'A new task',
            'priority': 'high'
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert Task.objects.filter(title='New Task').exists()
        assert response.data['title'] == 'New Task'

    def test_create_task_missing_title(self, authenticated_client, test_list):
        """Test creating task without title."""
        url = f'/api/tasks/list/{test_list.id}/'
        data = {
            'description': 'A new task'
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_get_task_success(self, authenticated_client, test_task):
        """Test getting a task."""
        url = f'/api/tasks/{test_task.id}/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['title'] == test_task.title

    def test_update_task_success(self, authenticated_client, test_task):
        """Test updating a task."""
        url = f'/api/tasks/{test_task.id}/'
        data = {
            'title': 'Updated Task',
            'priority': 'urgent'
        }
        response = authenticated_client.patch(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_task.refresh_from_db()
        assert test_task.title == 'Updated Task'
        assert test_task.priority == 'urgent'

    def test_delete_task_success(self, authenticated_client, test_task):
        """Test deleting a task."""
        url = f'/api/tasks/{test_task.id}/'
        response = authenticated_client.delete(url)
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not Task.objects.filter(id=test_task.id).exists()


@pytest.mark.django_db
class TestTaskAssignment:
    """Test task assignment operations."""

    def test_assign_task_success(self, authenticated_client, test_task, test_user):
        """Test assigning a task to a user."""
        url = f'/api/tasks/{test_task.id}/assign/'
        data = {
            'assignee_id': test_user.id
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_task.refresh_from_db()
        assert test_task.assignee == test_user

    def test_unassign_task_success(self, authenticated_client, test_task):
        """Test unassigning a task."""
        test_task.assignee = test_task.created_by
        test_task.save()
        url = f'/api/tasks/{test_task.id}/unassign/'
        response = authenticated_client.post(url)
        assert response.status_code == status.HTTP_200_OK
        test_task.refresh_from_db()
        assert test_task.assignee is None

    def test_assign_task_invalid_user(self, authenticated_client, test_task):
        """Test assigning task to non-existent user."""
        url = f'/api/tasks/{test_task.id}/assign/'
        data = {
            'assignee_id': 99999
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
class TestTaskMovement:
    """Test task movement (drag and drop)."""

    def test_move_task_success(self, authenticated_client, test_task, test_list2):
        """Test moving task to another list."""
        url = '/api/tasks/move/'
        data = {
            'task_id': test_task.id,
            'new_list_id': test_list2.id,
            'new_position': 0
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_task.refresh_from_db()
        assert test_task.list == test_list2
        assert test_task.position_order == 0

    def test_move_task_reorder(self, authenticated_client, test_task):
        """Test reordering task within same list."""
        url = '/api/tasks/move/'
        data = {
            'task_id': test_task.id,
            'new_list_id': test_task.list.id,
            'new_position': 5
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_task.refresh_from_db()
        assert test_task.position_order == 5

    def test_move_task_invalid_list(self, authenticated_client, test_task):
        """Test moving task to non-existent list."""
        url = '/api/tasks/move/'
        data = {
            'task_id': test_task.id,
            'new_list_id': 99999,
            'new_position': 0
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
class TestTaskLabels:
    """Test task label operations."""

    def test_create_label_success(self, authenticated_client, test_task):
        """Test creating a label."""
        url = f'/api/tasks/{test_task.id}/labels/'
        data = {
            'name': 'Bug',
            'color': '#ff0000'
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert Label.objects.filter(task=test_task, name='Bug').exists()

    def test_update_label_success(self, authenticated_client, test_task):
        """Test updating a label."""
        label = Label.objects.create(task=test_task, name='Bug', color='#ff0000')
        url = f'/api/tasks/labels/{label.id}/'
        data = {
            'name': 'Updated Bug',
            'color': '#00ff00'
        }
        response = authenticated_client.put(url, data)
        assert response.status_code == status.HTTP_200_OK
        label.refresh_from_db()
        assert label.name == 'Updated Bug'
        assert label.color == '#00ff00'

    def test_delete_label_success(self, authenticated_client, test_task):
        """Test deleting a label."""
        label = Label.objects.create(task=test_task, name='Bug', color='#ff0000')
        url = f'/api/tasks/labels/{label.id}/delete/'
        response = authenticated_client.delete(url)
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not Label.objects.filter(id=label.id).exists()


@pytest.mark.django_db
class TestTaskComments:
    """Test task comment operations."""

    def test_list_comments_empty(self, authenticated_client, test_task):
        """Test listing comments when empty."""
        url = f'/api/tasks/{test_task.id}/comments/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 0

    def test_create_comment_success(self, authenticated_client, test_task):
        """Test creating a comment."""
        url = f'/api/tasks/{test_task.id}/comments/'
        data = {
            'content': 'This is a comment'
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert Comment.objects.filter(task=test_task).exists()
        assert response.data['content'] == 'This is a comment'

    def test_create_comment_missing_content(self, authenticated_client, test_task):
        """Test creating comment without content."""
        url = f'/api/tasks/{test_task.id}/comments/'
        data = {}
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_update_own_comment_success(self, authenticated_client, test_comment):
        """Test updating own comment."""
        url = f'/api/tasks/comments/{test_comment.id}/'
        data = {
            'content': 'Updated comment'
        }
        response = authenticated_client.put(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_comment.refresh_from_db()
        assert test_comment.content == 'Updated comment'

    def test_delete_own_comment_success(self, authenticated_client, test_comment):
        """Test deleting own comment."""
        url = f'/api/tasks/comments/{test_comment.id}/delete/'
        response = authenticated_client.delete(url)
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not Comment.objects.filter(id=test_comment.id).exists()


@pytest.mark.django_db
class TestTaskSearch:
    """Test task search functionality."""

    def test_search_tasks_by_title(self, authenticated_client, test_task):
        """Test searching tasks by title."""
        url = f'/api/tasks/search/?query=Test'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) >= 1

    def test_search_tasks_by_description(self, authenticated_client, test_task):
        """Test searching tasks by description."""
        url = f'/api/tasks/search/?query=test'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK

    def test_search_tasks_empty_results(self, authenticated_client):
        """Test search with no results."""
        url = '/api/tasks/search/?query=nonexistent'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 0


@pytest.mark.django_db
class TestTaskDependencies:
    """Test task dependency operations."""

    def test_add_dependency_success(self, authenticated_client, test_task, test_list):
        """Test adding a task dependency."""
        dependent_task = Task.objects.create(
            list=test_list,
            title='Dependent Task',
            created_by=test_task.created_by
        )
        url = f'/api/tasks/{test_task.id}/dependencies/add/'
        data = {
            'depends_on_id': dependent_task.id
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert TaskDependency.objects.filter(
            task=test_task,
            depends_on=dependent_task
        ).exists()

    def test_get_dependencies_empty(self, authenticated_client, test_task):
        """Test getting dependencies when empty."""
        url = f'/api/tasks/{test_task.id}/dependencies/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 0

    def test_delete_dependency_success(self, authenticated_client, test_task, test_list):
        """Test deleting a dependency."""
        dependent_task = Task.objects.create(
            list=test_list,
            title='Dependent Task',
            created_by=test_task.created_by
        )
        dependency = TaskDependency.objects.create(
            task=test_task,
            depends_on=dependent_task
        )
        url = f'/api/tasks/dependencies/{dependency.id}/delete/'
        response = authenticated_client.delete(url)
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not TaskDependency.objects.filter(id=dependency.id).exists()

    def test_cannot_add_circular_dependency(self, authenticated_client, test_task, test_list):
        """Test that circular dependencies are prevented."""
        dependent_task = Task.objects.create(
            list=test_list,
            title='Dependent Task',
            created_by=test_task.created_by
        )
        # Create first dependency
        TaskDependency.objects.create(
            task=test_task,
            depends_on=dependent_task
        )
        # Try to create circular dependency
        url = f'/api/tasks/{dependent_task.id}/dependencies/add/'
        data = {
            'depends_on_id': test_task.id
        }
        response = authenticated_client.post(url, data)
        # Should fail or prevent circular dependency
        assert response.status_code in [status.HTTP_400_BAD_REQUEST, status.HTTP_403_FORBIDDEN]


@pytest.mark.django_db
class TestBulkOperations:
    """Test bulk task operations."""

    def test_bulk_update_tasks_success(self, authenticated_client, test_list, test_user):
        """Test bulk updating tasks."""
        task1 = Task.objects.create(
            list=test_list,
            title='Task 1',
            created_by=test_user
        )
        task2 = Task.objects.create(
            list=test_list,
            title='Task 2',
            created_by=test_user
        )
        url = '/api/tasks/bulk-update/'
        data = {
            'task_ids': [task1.id, task2.id],
            'updates': {
                'priority': 'urgent'
            }
        }
        response = authenticated_client.post(url, data)
        assert response.status_code == status.HTTP_200_OK
        task1.refresh_from_db()
        task2.refresh_from_db()
        assert task1.priority == 'urgent'
        assert task2.priority == 'urgent'
