from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import Count, Q, Avg
from django.db.models.functions import TruncDate, TruncMonth
from drf_spectacular.utils import extend_schema
from apps.tasks.models import Task, Label, Comment
from apps.boards.models import Board, BoardMember
from apps.lists.models import List
from datetime import datetime, timedelta


@extend_schema(
    tags=['Analytics'],
    summary="Get board analytics",
    description="Get comprehensive analytics for a specific board"
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def board_analytics(request, board_id):
    """
    Get comprehensive analytics for a board including:
    - Task statistics (total, completed, overdue)
    - Member productivity
    - Task distribution by priority
    - Activity timeline
    """
    # Verify user is a member of the board
    try:
        board = Board.objects.get(id=board_id, members__user=request.user)
    except Board.DoesNotExist:
        return Response(
            {'detail': 'Board not found or access denied.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Get date range for last 30 days
    thirty_days_ago = datetime.now() - timedelta(days=30)

    # Task Statistics
    total_tasks = Task.objects.filter(list__board=board).count()
    completed_tasks = Task.objects.filter(
        list__board=board,
        is_completed=True
    ).count()
    overdue_tasks = Task.objects.filter(
        list__board=board,
        due_date__lt=datetime.now(),
        is_completed=False
    ).count()

    # Tasks by priority
    tasks_by_priority = Task.objects.filter(list__board=board).values(
        'priority'
    ).annotate(
        count=Count('id')
    ).order_by('-count')

    # Tasks by status (completed vs pending)
    tasks_by_status = {
        'completed': completed_tasks,
        'pending': total_tasks - completed_tasks
    }

    # Member productivity
    members_data = BoardMember.objects.filter(
        board=board
    ).select_related('user').annotate(
        total_assigned=Count('user__assigned_tasks', filter=Q(
            user__assigned_tasks__list__board=board
        )),
        completed_assigned=Count('user__assigned_tasks', filter=Q(
            user__assigned_tasks__list__board=board,
            user__assigned_tasks__is_completed=True
        ))
    ).order_by('-total_assigned')

    member_productivity = []
    for member in members_data:
        completion_rate = (
            (member.completed_assigned / member.total_assigned * 100)
            if member.total_assigned > 0 else 0
        )
        member_productivity.append({
            'user_id': member.user.id,
            'full_name': member.user.full_name or member.user.email,
            'email': member.user.email,
            'role': member.role,
            'total_assigned': member.total_assigned,
            'completed_assigned': member.completed_assigned,
            'completion_rate': round(completion_rate, 2)
        })

    # Activity over time (last 30 days)
    from apps.boards.models import ActivityLog

    activity_over_time = ActivityLog.objects.filter(
        board=board,
        created_at__gte=thirty_days_ago
    ).annotate(
        date=TruncDate('created_at')
    ).values('date').annotate(
        count=Count('id')
    ).order_by('date')

    # Task creation timeline (last 30 days)
    task_creation_timeline = Task.objects.filter(
        list__board=board,
        created_at__gte=thirty_days_ago
    ).annotate(
        date=TruncDate('created_at')
    ).values('date').annotate(
        count=Count('id')
    ).order_by('date')

    # List statistics
    list_stats = List.objects.filter(board=board).annotate(
        total_tasks=Count('tasks'),
        completed_tasks=Count('tasks', filter=Q(tasks__is_completed=True))
    ).order_by('-total_tasks')

    lists_data = []
    for lst in list_stats:
        completion_rate = (
            (lst.completed_tasks / lst.total_tasks * 100)
            if lst.total_tasks > 0 else 0
        )
        lists_data.append({
            'id': lst.id,
            'title': lst.title,
            'total_tasks': lst.total_tasks,
            'completed_tasks': lst.completed_tasks,
            'completion_rate': round(completion_rate, 2)
        })

    # Comments activity
    total_comments = Comment.objects.filter(
        task__list__board=board
    ).count()

    # Most active members (by comments)
    most_active_commenters = Comment.objects.filter(
        task__list__board=board
    ).values('author__id', 'author__email', 'author__first_name', 'author__last_name', 'author__username').annotate(
        comment_count=Count('id')
    ).order_by('-comment_count')[:5]

    most_active_members = []
    for commenter in most_active_commenters:
        first_name = commenter['author__first_name'] or ''
        last_name = commenter['author__last_name'] or ''
        full_name = f"{first_name} {last_name}".strip() or commenter['author__username'] or commenter['author__email']
        most_active_members.append({
            'user_id': commenter['author__id'],
            'full_name': full_name,
            'email': commenter['author__email'],
            'comment_count': commenter['comment_count']
        })

    response_data = {
        'board': {
            'id': board.id,
            'title': board.title,
            'description': board.description
        },
        'tasks': {
            'total': total_tasks,
            'completed': completed_tasks,
            'pending': total_tasks - completed_tasks,
            'overdue': overdue_tasks,
            'completion_rate': round((completed_tasks / total_tasks * 100) if total_tasks > 0 else 0, 2),
            'by_priority': list(tasks_by_priority),
            'by_status': tasks_by_status
        },
        'comments': {
            'total': total_comments,
            'most_active_members': most_active_members
        },
        'members': member_productivity,
        'lists': lists_data,
        'activity_over_time': list(activity_over_time),
        'task_creation_timeline': list(task_creation_timeline),
        'generated_at': datetime.now().isoformat()
    }

    return Response(response_data, status=status.HTTP_200_OK)


@extend_schema(
    tags=['Analytics'],
    summary="Get user dashboard analytics",
    description="Get personal analytics for the logged-in user"
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_dashboard(request):
    """
    Get personal dashboard analytics including:
    - Boards the user is part of
    - Tasks assigned to the user
    - Recent activity
    - Upcoming deadlines
    """
    user = request.user

    # Get all boards user is a member of
    boards = Board.objects.filter(
        members__user=user
    ).select_related('members__user').annotate(
        total_tasks=Count('lists__tasks', distinct=True),
        completed_tasks=Count('lists__tasks', filter=Q(
            lists__tasks__is_completed=True
        ), distinct=True)
    )

    boards_data = []
    for board in boards:
        completion_rate = (
            (board.completed_tasks / board.total_tasks * 100)
            if board.total_tasks > 0 else 0
        )
        boards_data.append({
            'id': board.id,
            'title': board.title,
            'description': board.description,
            'background_color': board.background_color,
            'total_tasks': board.total_tasks,
            'completed_tasks': board.completed_tasks,
            'completion_rate': round(completion_rate, 2)
        })

    # Tasks assigned to user
    assigned_tasks = Task.objects.filter(
        assignee=user
    ).select_related('list__board').order_by('-created_at')

    tasks_summary = {
        'total': assigned_tasks.count(),
        'completed': assigned_tasks.filter(is_completed=True).count(),
        'pending': assigned_tasks.filter(is_completed=False).count(),
        'overdue': assigned_tasks.filter(
            due_date__lt=datetime.now(),
            is_completed=False
        ).count()
    }

    # Upcoming deadlines (next 7 days)
    seven_days_from_now = datetime.now() + timedelta(days=7)
    upcoming_deadlines = Task.objects.filter(
        assignee=user,
        due_date__gte=datetime.now(),
        due_date__lte=seven_days_from_now,
        is_completed=False
    ).select_related('list__board').order_by('due_date')[:10]

    upcoming_data = []
    for task in upcoming_deadlines:
        upcoming_data.append({
            'id': task.id,
            'title': task.title,
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'priority': task.priority,
            'board_title': task.list.board.title,
            'list_title': task.list.title
        })

    # Recent activity (across all boards)
    from apps.boards.models import ActivityLog

    recent_activity = ActivityLog.objects.filter(
        board__members__user=user
    ).select_related('user').order_by('-created_at')[:20]

    activity_data = []
    for activity in recent_activity:
        activity_data.append({
            'id': activity.id,
            'action_type': activity.action_type,
            'entity_type': activity.entity_type,
            'board_title': activity.board.title,
            'user': activity.user.full_name or activity.user.email,
            'created_at': activity.created_at.isoformat(),
            'details': {
                'old_value': activity.old_value,
                'new_value': activity.new_value
            }
        })

    response_data = {
        'user': {
            'id': user.id,
            'full_name': user.full_name,
            'email': user.email
        },
        'boards': boards_data,
        'tasks_summary': tasks_summary,
        'upcoming_deadlines': upcoming_data,
        'recent_activity': activity_data,
        'generated_at': datetime.now().isoformat()
    }

    return Response(response_data, status=status.HTTP_200_OK)
