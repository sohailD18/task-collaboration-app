from django.contrib import admin
from .models import List


@admin.register(List)
class ListAdmin(admin.ModelAdmin):
    list_display = ['title', 'board', 'position_order', 'created_at']
    list_filter = ['created_at']
    search_fields = ['title', 'board__title']
    readonly_fields = ['created_at', 'updated_at']
