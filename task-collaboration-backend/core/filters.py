import django_filters


class SearchFilter(django_filters.FilterSet):
    """
    Base search filter class.
    """
    search = django_filters.CharFilter(method='filter_search')

    def filter_search(self, queryset, name, value):
        """
        Filter queryset based on search query.
        Override this method in subclasses.
        """
        return queryset
