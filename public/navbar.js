document.getElementById('nav-usernameDisplay').textContent = currentUser;

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}