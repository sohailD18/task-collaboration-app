from django.urls import path
from .views import BoardListsView, ListDetailView, reorder_lists

app_name = 'lists'

urlpatterns = [
    # Board Lists
    path('board/<int:board_id>/lists/', BoardListsView.as_view(), name='board-lists'),

    # List CRUD
    path('<int:id>/', ListDetailView.as_view(), name='list-detail'),

    # Reorder Lists
    path('reorder/', reorder_lists, name='reorder-lists'),
]
