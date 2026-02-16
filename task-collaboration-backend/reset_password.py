#!/usr/bin/env python
"""
Script to reset password for a user.
Usage: python reset_password.py <email> <new_password>
"""
import os
import sys
import django

# Setup Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.authentication.models import User

def reset_password(email, new_password):
    try:
        user = User.objects.get(email=email)
        user.set_password(new_password)
        user.save()
        print(f"[SUCCESS] Password successfully reset for user: {user.email}")
        print(f"  Username: {user.username}")
        print(f"  New password: {new_password}")
        return True
    except User.DoesNotExist:
        print(f"[ERROR] User with email '{email}' not found")
        return False

if __name__ == '__main__':
    if len(sys.argv) != 3:
        print("Usage: python reset_password.py <email> <new_password>")
        print("\nExample:")
        print("  python reset_password.py john@example.com NewPassword123!")
        sys.exit(1)

    email = sys.argv[1]
    new_password = sys.argv[2]

    reset_password(email, new_password)
