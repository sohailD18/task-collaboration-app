from django.db import models
from apps.boards.models import Board


class List(models.Model):
    """
    List model - represents a column in a board (like a Trello list).
    """
    board = models.ForeignKey(
        Board,
        on_delete=models.CASCADE,
        related_name='lists'
    )
    title = models.CharField(max_length=255)
    position_order = models.FloatField(default=0, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'lists'
        ordering = ['position_order']
        indexes = [
            models.Index(fields=['board', 'position_order']),
        ]

    def __str__(self):
        return f"{self.board.title} - {self.title}"

    @property
    def tasks_count(self):
        return self.tasks.count()
