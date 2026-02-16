from django.urls import path
from .views import (
    ListTasksView,
    TaskDetailView,
    assign_task,
    unassign_task,
    move_task,
    bulk_update_tasks,
    search_tasks,
    create_label,
    update_label,
    delete_label,
    TaskCommentsView,
    update_comment,
    delete_comment,
    TaskAttachmentsView,
    download_attachment,
    delete_attachment,
    get_task_dependencies,
    add_task_dependency,
    delete_task_dependency,
    search_tasks_for_dependency,
)

app_name = 'tasks'

urlpatterns = [
    # List Tasks
    path('list/<int:list_id>/tasks/', ListTasksView.as_view(), name='list-tasks'),

    # Task CRUD
    path('<int:id>/', TaskDetailView.as_view(), name='task-detail'),

    # Task Operations
    path('<int:task_id>/assign/', assign_task, name='task-assign'),
    path('<int:task_id>/unassign/', unassign_task, name='task-unassign'),
    path('move/', move_task, name='task-move'),
    path('bulk-update/', bulk_update_tasks, name='task-bulk-update'),

    # Search
    path('search/', search_tasks, name='task-search'),

    # Labels
    path('<int:task_id>/labels/', create_label, name='create-label'),
    path('labels/<int:label_id>/', update_label, name='update-label'),
    path('labels/<int:label_id>/delete/', delete_label, name='delete-label'),

    # Comments
    path('<int:task_id>/comments/', TaskCommentsView.as_view(), name='task-comments'),
    path('comments/<int:comment_id>/', update_comment, name='update-comment'),
    path('comments/<int:comment_id>/delete/', delete_comment, name='delete-comment'),

    # Attachments
    path('<int:task_id>/attachments/', TaskAttachmentsView.as_view(), name='task-attachments'),
    path('attachments/<int:attachment_id>/download/', download_attachment, name='download-attachment'),
    path('attachments/<int:attachment_id>/delete/', delete_attachment, name='delete-attachment'),

    # Dependencies
    path('<int:task_id>/dependencies/', get_task_dependencies, name='task-dependencies'),
    path('<int:task_id>/dependencies/add/', add_task_dependency, name='add-dependency'),
    path('dependencies/<int:dependency_id>/delete/', delete_task_dependency, name='delete-dependency'),
    path('<int:task_id>/dependencies/search/', search_tasks_for_dependency, name='search-dependency-tasks'),
]
