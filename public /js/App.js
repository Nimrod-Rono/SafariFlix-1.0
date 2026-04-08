// Global variables
let currentUser = null;
let currentCategory = 'All Movies';

// API calls
const API = {
    baseURL: '/api',
    
    async request(endpoint, options = {}) {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(`${this.baseURL}${endpoint}`, {
            ...options,
            headers
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Something went wrong');
        }
        
        return response.json();
    },
    
    getMovies(category = 'All Movies', search = '') {
        let url = '/movies';
        const params = new URLSearchParams();
        if (category) params.append('category', category);
        if (search) params.append('search', search);
        if (params.toString()) url += `?${params.toString()}`;
        return this.request(url);
    },
    
    getMovie(id) {
        return this.request(`/movies/${id}`);
    },
    
    uploadMovie(formData) {
        return fetch(`${this.baseURL}/movies`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: formData
        }).then(res => res.json());
    },
    
    getReviews(movieId) {
        return this.request(`/reviews/movie/${movieId}`);
    },
    
    addReview(movieId, rating, content) {
        return this.request('/reviews', {
            method: 'POST',
            body: JSON.stringify({ movieId, rating, content })
        });
    },
    
    getComments(movieId) {
        return this.request(`/comments/movie/${movieId}`);
    },
    
    addComment(movieId, content, parentCommentId = null) {
        return this.request('/comments', {
            method: 'POST',
            body: JSON.stringify({ movieId, content, parentCommentId })
        });
    },
    
    getUserProfile(userId) {
        return this.request(`/users/${userId}`);
    },
    
    followUser(userId) {
        return this.request(`/users/follow/${userId}`, { method: 'POST' });
    },
    
    unfollowUser(userId) {
        return this.request(`/users/unfollow/${userId}`, { method: 'POST' });
    },
    
    getActivityFeed() {
        return this.request('/users/feed/activity');
    },
    
    login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    },
    
    register(username, email, password) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, email, password })
        });
    }
};

// Auth functions
function setAuth(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    currentUser = user;
    updateUIForAuth();
}

function clearAuth() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    updateUIForAuth();
}

function updateUIForAuth() {
    const authButtons = document.getElementById('authButtons');
    const userMenu = document.getElementById('userMenu');
    
    if (currentUser) {
        authButtons.style.display = 'none';
        userMenu.style.display = 'block';
        const userAvatar = document.getElementById('userAvatar');
        if (userAvatar) {
            userAvatar.textContent = currentUser.username.charAt(0).toUpperCase();
        }
    } else {
        authButtons.style.display = 'flex';
        userMenu.style.display = 'none';
    }
}

// Load movies
async function loadMovies(category = 'All Movies', search = '') {
    const moviesGrid = document.getElementById('moviesGrid');
    if (!moviesGrid) return;
    
    moviesGrid.innerHTML = '<div class="loading"><div class="loading-spinner"></div></div>';
    
    try {
        const movies = await API.getMovies(category, search);
        
        if (movies.length === 0) {
            moviesGrid.innerHTML = '<p>No movies found.</p>';
            return;
        }
        
        moviesGrid.innerHTML = movies.map(movie => `
            <div class="movie-card" onclick="viewMovie('${movie._id}')">
                <div class="movie-poster">
                    <img src="${movie.poster}" alt="${movie.title}">
                    <div class="movie-rating">
                        <i class="fas fa-star"></i>
                        <span>${movie.averageRating ? movie.averageRating.toFixed(1) : '0'}</span>
                    </div>
                </div>
                <div class="movie-info">
                    <h3>${movie.title}</h3>
                    <p>${movie.description.substring(0, 100)}...</p>
                    <span class="movie-category">${movie.category}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading movies:', error);
        moviesGrid.innerHTML = '<p>Error loading movies. Please try again.</p>';
    }
}

// Load activity feed
async function loadActivityFeed() {
    const activityFeed = document.getElementById('activityFeed');
    if (!activityFeed || !currentUser) return;
    
    try {
        const activities = await API.getActivityFeed();
        
        if (activities.length === 0) {
            activityFeed.innerHTML = '<p>No recent activity.</p>';
            return;
        }
        
        activityFeed.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-avatar">
                    ${activity.user.username.charAt(0).toUpperCase()}
                </div>
                <div class="activity-content">
                    <p>${activity.description}</p>
                    <div class="activity-time">
                        ${new Date(activity.createdAt).toLocaleDateString()}
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading activity feed:', error);
    }
}

// View movie
function viewMovie(movieId) {
    window.location.href = `/movie/${movieId}`;
}

// Search functionality
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            const searchTerm = searchInput.value;
            if (searchTerm) {
                window.location.href = `/search?q=${encodeURIComponent(searchTerm)}`;
            }
        });
    }
    
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const searchTerm = searchInput.value;
                if (searchTerm) {
                    window.location.href = `/search?q=${encodeURIComponent(searchTerm)}`;
                }
            }
        });
    }
}

// Category filters
function setupCategoryFilters() {
    const categoryBtns = document.querySelectorAll('.category-btn');
    
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const category = btn.dataset.category;
            currentCategory = category;
            loadMovies(category);
        });
    });
}

// Initialize page based on current URL
function initPage() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        currentUser = JSON.parse(user);
        updateUIForAuth();
        loadActivityFeed();
    }
    
    setupSearch();
    setupCategoryFilters();
    
    // Load movies on home page
    if (window.location.pathname === '/') {
        loadMovies();
    }
    
    // Handle logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            clearAuth();
            window.location.href = '/';
        });
    }
    
    // Navigation
    const uploadLink = document.getElementById('uploadLink');
    if (uploadLink) {
        uploadLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentUser) {
                window.location.href = '/upload';
            } else {
                alert('Please login to upload movies');
                window.location.href = '/login';
            }
        });
    }
    
    const profileLink = document.getElementById('profileLink');
    if (profileLink) {
        profileLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentUser) {
                window.location.href = `/profile/${currentUser.id}`;
            } else {
                alert('Please login to view your profile');
                window.location.href = '/login';
            }
        });
    }
}

// Run initialization
document.addEventListener('DOMContentLoaded', initPage);

// Export functions for use in other pages
window.viewMovie = viewMovie;
window.API = API;
window.currentUser = () => currentUser;