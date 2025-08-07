// Mobile Navigation
document.addEventListener('DOMContentLoaded', function() {
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');

    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        // Close menu when clicking on a link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    // Initialize page-specific functionality
    initializeCurrentPage();
});

function initializeCurrentPage() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    switch(currentPage) {
        case 'index.html':
        case '':
            initializeHomePage();
            break;
        case 'location-updates.html':
            initializeLocationPage();
            break;
        case 'register.html':
            initializeRegisterPage();
            break;
    }
}

// Home Page Functionality
function initializeHomePage() {
    loadCurrentLocation();
}

function loadCurrentLocation() {
    const locationText = document.getElementById('current-location-text');
    const locationTime = document.getElementById('location-time');
    
    if (locationText && locationTime) {
        // Get today's location from localStorage or show default
        const today = new Date().toISOString().split('T')[0];
        const locations = JSON.parse(localStorage.getItem('foodTruckLocations') || '{}');
        const todayLocation = locations[today];
        
        if (todayLocation) {
            if (todayLocation.holiday) {
                locationText.textContent = '🎄 Closed for Holiday';
                locationText.style.color = '#dc3545';
            } else {
                locationText.textContent = `${todayLocation.address} (${todayLocation.time})`;
                locationText.style.color = '#333';
            }
            locationTime.textContent = `Updated: ${new Date(todayLocation.timestamp).toLocaleString()}`;
        } else {
            locationText.textContent = 'Location TBD - Check back later!';
            locationTime.textContent = 'No updates yet today';
        }
    }
}

// Enhanced Location Updates Page Functionality
function initializeLocationPage() {
    const locationForm = document.getElementById('location-form');
    const getLocationBtn = document.getElementById('get-location-btn');
    
    if (locationForm) {
        // Set today's date as default
        const dateInput = document.getElementById('location-date');
        if (dateInput) {
            dateInput.value = new Date().toISOString().split('T')[0];
        }
        
        locationForm.addEventListener('submit', handleLocationSubmit);
    }
    
    // Add geolocation functionality
    if (getLocationBtn) {
        getLocationBtn.addEventListener('click', getCurrentLocation);
    }
    
    loadSchedule();
    loadLocationHistory();
}

function getCurrentLocation() {
    const statusDiv = document.getElementById('location-status');
    const getLocationBtn = document.getElementById('get-location-btn');
    const latitudeInput = document.getElementById('latitude');
    const longitudeInput = document.getElementById('longitude');
    const addressInput = document.getElementById('location-address');
    
    // Show loading status
    showLocationStatus('loading', '🔄 Getting your location...');
    getLocationBtn.disabled = true;
    getLocationBtn.textContent = '🔄 Getting Location...';
    
    if (!navigator.geolocation) {
        showLocationStatus('error', '❌ Geolocation is not supported by this browser.');
        resetLocationButton();
        return;
    }
    
    const options = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
    };
    
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            const accuracy = position.coords.accuracy;
            
            // Update coordinate fields
            latitudeInput.value = latitude.toFixed(6);
            longitudeInput.value = longitude.toFixed(6);
            
            // Try to get address from coordinates
            reverseGeocode(latitude, longitude);
            
            showLocationStatus('success', 
                `✅ Location captured successfully! (Accuracy: ${Math.round(accuracy)}m)`);
            resetLocationButton();
        },
        function(error) {
            let errorMessage = '❌ ';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += 'Location access denied. Please enable location permissions.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += 'Location information unavailable.';
                    break;
                case error.TIMEOUT:
                    errorMessage += 'Location request timed out. Please try again.';
                    break;
                default:
                    errorMessage += 'An unknown error occurred while retrieving location.';
                    break;
            }
            showLocationStatus('error', errorMessage);
            resetLocationButton();
        },
        options
    );
}

function reverseGeocode(latitude, longitude) {
    const addressInput = document.getElementById('location-address');
    
    // Using a simple reverse geocoding approach
    // In a real application, you'd use a proper geocoding service
    fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`)
        .then(response => response.json())
        .then(data => {
            if (data && data.locality && data.principalSubdivision) {
                const address = `${data.locality}, ${data.principalSubdivision}`;
                if (!addressInput.value) {
                    addressInput.value = address;
                }
                showLocationStatus('success', 
                    `✅ Location and address captured: ${address}`);
            }
        })
        .catch(error => {
            console.log('Reverse geocoding failed:', error);
            // Don't show error for this, as coordinates are still captured
        });
}

function showLocationStatus(type, message) {
    const statusDiv = document.getElementById('location-status');
    statusDiv.className = `location-status ${type}`;
    statusDiv.textContent = message;
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 5000);
    }
}

function resetLocationButton() {
    const getLocationBtn = document.getElementById('get-location-btn');
    getLocationBtn.disabled = false;
    getLocationBtn.textContent = '📍 Get Current Location';
}

// Update the handleLocationSubmit function to include coordinates
function handleLocationSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const locationData = {
        date: formData.get('date'),
        address: formData.get('address'),
        latitude: formData.get('latitude'),
        longitude: formData.get('longitude'),
        time: formData.get('time'),
        notes: formData.get('notes'),
        holiday: formData.get('holiday') === 'on',
        timestamp: new Date().toISOString()
    };
    
    // Validate required fields
    if (!locationData.date || (!locationData.address && !locationData.holiday)) {
        alert('Please fill in all required fields.');
        return;
    }
    
    // Save to localStorage
    const locations = JSON.parse(localStorage.getItem('foodTruckLocations') || '{}');
    locations[locationData.date] = locationData;
    localStorage.setItem('foodTruckLocations', JSON.stringify(locations));
    
    // Show success message
    alert('Location updated successfully!');
    
    // Reset form
    e.target.reset();
    document.getElementById('location-date').value = new Date().toISOString().split('T')[0];
    
    // Clear coordinates
    document.getElementById('latitude').value = '';
    document.getElementById('longitude').value = '';
    
    // Hide status message
    document.getElementById('location-status').style.display = 'none';
    
    // Reload displays
    loadSchedule();
    loadLocationHistory();
}

function loadSchedule() {
    const scheduleContainer = document.getElementById('schedule-container');
    if (!scheduleContainer) return;
    
    const locations = JSON.parse(localStorage.getItem('foodTruckLocations') || '{}');
    const today = new Date();
    const schedule = [];
    
    // Generate next 7 days
    for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
        const dateDisplay = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const locationData = locations[dateStr];
        schedule.push({
            date: dateStr,
            dayName,
            dateDisplay,
            data: locationData
        });
    }
    
    scheduleContainer.innerHTML = schedule.map(item => {
        if (item.data) {
            if (item.data.holiday) {
                return `
                    <div class="schedule-item holiday">
                        <h3>${item.dayName}</h3>
                        <p><strong>${item.dateDisplay}</strong></p>
                        <p>🎄 Closed for Holiday</p>
                        ${item.data.notes ? `<p><em>${item.data.notes}</em></p>` : ''}
                    </div>
                `;
            } else {
                const coordinatesInfo = item.data.latitude && item.data.longitude 
                    ? `<p><small>📍 ${parseFloat(item.data.latitude).toFixed(4)}, ${parseFloat(item.data.longitude).toFixed(4)}</small></p>`
                    : '';
                
                return `
                    <div class="schedule-item">
                        <h3>${item.dayName}</h3>
                        <p><strong>${item.dateDisplay}</strong></p>
                        <p>📍 ${item.data.address}</p>
                        <p>🕒 ${item.data.time}</p>
                        ${coordinatesInfo}
                        ${item.data.notes ? `<p><em>${item.data.notes}</em></p>` : ''}
                    </div>
                `;
            }
        } else {
            return `
                <div class="schedule-item">
                    <h3>${item.dayName}</h3>
                    <p><strong>${item.dateDisplay}</strong></p>
                    <p>Location TBD</p>
                </div>
            `;
        }
    }).join('');
}

function loadLocationHistory() {
    const historyContainer = document.getElementById('location-history');
    if (!historyContainer) return;
    
    const locations = JSON.parse(localStorage.getItem('foodTruckLocations') || '{}');
    const sortedDates = Object.keys(locations).sort().reverse().slice(0, 10);
    
    if (sortedDates.length === 0) {
        historyContainer.innerHTML = '<p>No location history yet.</p>';
        return;
    }
    
    historyContainer.innerHTML = sortedDates.map(date => {
        const location = locations[date];
        const dateObj = new Date(date);
        const displayDate = dateObj.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        
        if (location.holiday) {
            return `
                <div class="location-item">
                    <h3>${displayDate}</h3>
                    <p>🎄 Closed for Holiday</p>
                    ${location.notes ? `<p><em>${location.notes}</em></p>` : ''}
                </div>
            `;
        } else {
            const coordinatesInfo = location.latitude && location.longitude 
                ? `<p><small>📍 Coordinates: ${parseFloat(location.latitude).toFixed(4)}, ${parseFloat(location.longitude).toFixed(4)}</small></p>`
                : '';
            
            return `
                <div class="location-item">
                    <h3>${displayDate}</h3>
                    <p>📍 ${location.address}</p>
                    <p>🕒 ${location.time}</p>
                    ${coordinatesInfo}
                    ${location.notes ? `<p><em>${location.notes}</em></p>` : ''}
                </div>
            `;
        }
    }).join('');
}

// Register Page Functionality
function initializeRegisterPage() {
    const registerForm = document.getElementById('register-form');
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegistration);
        
        // Add real-time validation
        const inputs = registerForm.querySelectorAll('input[required]');
        inputs.forEach(input => {
            input.addEventListener('blur', validateField);
            input.addEventListener('input', clearError);
        });
    }
}

function validateField(e) {
    const field = e.target;
    const fieldName = field.name;
    const value = field.value.trim();
    
    clearError(e);
    
    switch(fieldName) {
        case 'fullName':
            if (value.length < 2) {
                showError(field, 'Name must be at least 2 characters long');
                return false;
            }
            break;
            
        case 'email':
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                showError(field, 'Please enter a valid email address');
                return false;
            }
            break;
            
        case 'phone':
            const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
            const cleanPhone = value.replace(/\D/g, '');
            if (cleanPhone.length < 10) {
                showError(field, 'Please enter a valid phone number');
                return false;
            }
            break;
    }
    
    return true;
}

function showError(field, message) {
    const errorId = field.name + '-error';
    const errorElement = document.getElementById(errorId);
    if (errorElement) {
        errorElement.textContent = message;
        field.style.borderColor = '#dc3545';
    }
}

function clearError(e) {
    const field = e.target;
    const errorId = field.name + '-error';
    const errorElement = document.getElementById(errorId);
    if (errorElement) {
        errorElement.textContent = '';
        field.style.borderColor = '#ddd';
    }
}

function handleRegistration(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const registrationData = {
        fullName: formData.get('fullName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        favoriteFood: formData.get('favoriteFood'),
        notifications: formData.getAll('notifications'),
        terms: formData.get('terms'),
        timestamp: new Date().toISOString()
    };
    
    // Validate all required fields
    let isValid = true;
    const requiredFields = ['fullName', 'email', 'phone'];
    
    requiredFields.forEach(fieldName => {
        const field = document.querySelector(`[name="${fieldName}"]`);
        if (!validateField({ target: field })) {
            isValid = false;
        }
    });
    
    // Check terms agreement
    if (!registrationData.terms) {
        const termsError = document.getElementById('terms-error');
        if (termsError) {
            termsError.textContent = 'You must agree to receive updates';
        }
        isValid = false;
    }
    
    if (!isValid) {
        return;
    }
    
    // Save registration data
    const registrations = JSON.parse(localStorage.getItem('foodTruckRegistrations') || '[]');
    registrations.push(registrationData);
    localStorage.setItem('foodTruckRegistrations', JSON.stringify(registrations));
    
    // Show success message
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('success-message').style.display = 'block';
    
    // Scroll to success message
    document.getElementById('success-message').scrollIntoView({ behavior: 'smooth' });
}

// Utility Functions
function formatPhoneNumber(phoneNumber) {
    const cleaned = phoneNumber.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) {
        return '(' + match[1] + ') ' + match[2] + '-' + match[3];
    }
    return phoneNumber;
}

// Add phone number formatting
document.addEventListener('input', function(e) {
    if (e.target.type === 'tel') {
        e.target.value = formatPhoneNumber(e.target.value);
    }
});
