from django.contrib import admin
from .models import Board, BoardMember, ActivityLog


@admin.register(Board)
class BoardAdmin(admin.ModelAdmin):
    list_display = ['title', 'owner', 'is_public', 'created_at']
    list_filter = ['is_public', 'created_at']
    search_fields = ['title', 'description']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(BoardMember)
class BoardMemberAdmin(admin.ModelAdmin):
    list_display = ['board', 'user', 'role', 'joined_at']
    list_filter = ['role', 'joined_at']
    search_fields = ['board__title', 'user__email']


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ['board', 'user', 'action_type', 'entity_type', 'created_at']
    list_filter = ['action_type', 'entity_type', 'created_at']
    search_fields = ['board__title', 'user__email']
    readonly_fields = ['created_at']
