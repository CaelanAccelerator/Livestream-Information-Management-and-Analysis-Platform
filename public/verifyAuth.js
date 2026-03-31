var currentUser = localStorage.getItem('currentUser');
var userRole = localStorage.getItem('userRole');

// Don't redirect on login page
if (!window.location.pathname.includes('index.html') && !window.location.pathname.includes('auth')) {
    if (!currentUser) {
        window.location.href = 'index.html';
    }
}