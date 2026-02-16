// Copy and paste this into your browser's Developer Tools Console on your frontend app
// This will show us what's actually stored and being sent

console.log('=== Authentication Debug ===');
console.log('Access Token:', localStorage.getItem('access_token')?.substring(0, 50) + '...');
console.log('Refresh Token:', localStorage.getItem('refresh_token')?.substring(0, 50) + '...');
console.log('User from localStorage:', localStorage.getItem('user'));

// Try to decode the JWT token
const token = localStorage.getItem('access_token');
if (token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        console.log('JWT Token Payload:', payload);
        console.log('User ID from token:', payload.user_id);
    } catch (e) {
        console.error('Error decoding token:', e);
    }
}

console.log('=== End Auth Debug ===');
