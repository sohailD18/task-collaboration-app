import django_filters
from .models import Board


class BoardFilter(django_filters.FilterSet):
    """
    Filter class for Board model.
    """
    title = django_filters.CharFilter(lookup_expr='icontains')
    description = django_filters.CharFilter(lookup_expr='icontains')
    owner = django_filters.NumberFilter(field_name='owner__id')
    created_after = django_filters.DateTimeFilter(field_name='created_at', lookup_expr='gte')
    created_before = django_filters.DateTimeFilter(field_name='created_at', lookup_expr='lte')

    class Meta:
        model = Board
        fields = ['title', 'description', 'owner', 'is_public', 'created_after', 'created_before']
