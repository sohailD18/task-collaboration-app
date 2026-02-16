from django.urls import path
from .views import (
    BoardListCreateView,
    BoardDetailView,
    BoardMemberListView,
    BoardMemberDetailView,
    BoardActivityListView,
)

app_name = 'boards'

urlpatterns = [
    # Board CRUD
    path('', BoardListCreateView.as_view(), name='board-list-create'),
    path('<int:id>/', BoardDetailView.as_view(), name='board-detail'),

    # Board Members
    path('<int:board_id>/members/', BoardMemberListView.as_view(), name='board-members'),
    path('members/<int:id>/', BoardMemberDetailView.as_view(), name='board-member-detail'),

    # Board Activities
    path('<int:board_id>/activity/', BoardActivityListView.as_view(), name='board-activity'),
]
