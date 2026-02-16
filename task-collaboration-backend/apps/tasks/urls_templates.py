from django.urls import path
from .views_templates import (
    TaskTemplateListCreateView,
    TaskTemplateDetailView,
    create_task_from_template,
)

app_name = 'templates'

urlpatterns = [
    path('', TaskTemplateListCreateView.as_view(), name='template-list'),
    path('<int:id>/', TaskTemplateDetailView.as_view(), name='template-detail'),
    path('<int:template_id>/create-task/', create_task_from_template, name='create-from-template'),
]
