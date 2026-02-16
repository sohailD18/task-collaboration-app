from django.contrib import admin
from .models import Task, Label


class LabelInline(admin.TabularInline):
    model = Label
    extra = 1


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ['title', 'list', 'assignee', 'priority', 'is_completed', 'due_date', 'created_at']
    list_filter = ['priority', 'is_completed', 'created_at', 'due_date']
    search_fields = ['title', 'description', 'assignee__email']
    readonly_fields = ['created_at', 'updated_at']
    inlines = [LabelInline]


@admin.register(Label)
class LabelAdmin(admin.ModelAdmin):
    list_display = ['name', 'color', 'task']
    search_fields = ['name', 'task__title']
