from django.urls import path
from .views import board_analytics, user_dashboard

app_name = 'analytics'

urlpatterns = [
    path('board/<int:board_id>/', board_analytics, name='board-analytics'),
    path('dashboard/', user_dashboard, name='user-dashboard'),
]
