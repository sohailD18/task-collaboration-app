"""
Tests for Authentication API endpoints.
"""

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

User = get_user_model()


@pytest.mark.django_db
class TestUserRegistration:
    """Test user registration endpoint."""

    def test_register_user_success(self, api_client):
        """Test successful user registration."""
        url = '/api/auth/register/'
        data = {
            'email': 'newuser@example.com',
            'username': 'newuser',
            'password': 'newpass123',
            'first_name': 'New',
            'last_name': 'User'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert User.objects.filter(email='newuser@example.com').exists()
        assert 'access' in response.data
        assert 'refresh' in response.data
        assert response.data['user']['email'] == 'newuser@example.com'

    def test_register_user_missing_email(self, api_client):
        """Test registration with missing email."""
        url = '/api/auth/register/'
        data = {
            'username': 'newuser',
            'password': 'newpass123'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_user_missing_password(self, api_client):
        """Test registration with missing password."""
        url = '/api/auth/register/'
        data = {
            'email': 'newuser@example.com',
            'username': 'newuser'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_user_duplicate_email(self, api_client, test_user):
        """Test registration with duplicate email."""
        url = '/api/auth/register/'
        data = {
            'email': test_user.email,
            'username': 'differentuser',
            'password': 'newpass123'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_user_weak_password(self, api_client):
        """Test registration with weak password."""
        url = '/api/auth/register/'
        data = {
            'email': 'newuser@example.com',
            'username': 'newuser',
            'password': '123'  # Too short
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestUserLogin:
    """Test user login endpoint."""

    def test_login_success(self, api_client, test_user):
        """Test successful login."""
        url = '/api/auth/login/'
        data = {
            'email': test_user.email,
            'password': 'testpass123'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data
        assert 'refresh' in response.data
        assert response.data['user']['email'] == test_user.email

    def test_login_wrong_email(self, api_client):
        """Test login with wrong email."""
        url = '/api/auth/login/'
        data = {
            'email': 'wrong@example.com',
            'password': 'testpass123'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_wrong_password(self, api_client, test_user):
        """Test login with wrong password."""
        url = '/api/auth/login/'
        data = {
            'email': test_user.email,
            'password': 'wrongpassword'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_missing_fields(self, api_client):
        """Test login with missing fields."""
        url = '/api/auth/login/'
        data = {
            'email': 'test@example.com'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestUserProfile:
    """Test user profile endpoint."""

    def test_get_profile_success(self, authenticated_client, test_user):
        """Test getting user profile."""
        url = '/api/auth/profile/'
        response = authenticated_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['email'] == test_user.email
        assert response.data['username'] == test_user.username

    def test_get_profile_unauthorized(self, api_client):
        """Test getting profile without authentication."""
        url = '/api/auth/profile/'
        response = api_client.get(url)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_update_profile_success(self, authenticated_client, test_user):
        """Test updating user profile."""
        url = '/api/auth/profile/'
        data = {
            'first_name': 'Updated',
            'last_name': 'Name'
        }
        response = authenticated_client.patch(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_user.refresh_from_db()
        assert test_user.first_name == 'Updated'
        assert test_user.last_name == 'Name'

    def test_update_profile_email_not_allowed(self, authenticated_client, test_user):
        """Test that email cannot be updated."""
        url = '/api/auth/profile/'
        data = {
            'email': 'newemail@example.com'
        }
        response = authenticated_client.patch(url, data)
        assert response.status_code == status.HTTP_200_OK
        test_user.refresh_from_db()
        assert test_user.email != 'newemail@example.com'


@pytest.mark.django_db
class TestTokenRefresh:
    """Test token refresh endpoint."""

    def test_refresh_token_success(self, api_client, auth_tokens):
        """Test successful token refresh."""
        url = '/api/auth/token/refresh/'
        data = {
            'refresh': auth_tokens['refresh']
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data

    def test_refresh_token_invalid(self, api_client):
        """Test refresh with invalid token."""
        url = '/api/auth/token/refresh/'
        data = {
            'refresh': 'invalid_token'
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
