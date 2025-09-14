const qInput = document.getElementById('q');
const clearBtn = document.getElementById('clear');
const typeChips = document.querySelectorAll('.chip');
const minRatingSelect = document.getElementById('minRating');
const sortBySelect = document.getElementById('sortBy');
const distanceSlider = document.getElementById('distance');
const distValSpan = document.getElementById('distVal');
const openNowCheckbox = document.getElementById('openNow');
const priceChips = document.querySelectorAll('.price-chip');
const featureTags = document.querySelectorAll('.feature-tag');
const gridContainer = document.getElementById('grid');
const emptyContainer = document.getElementById('empty');
const countDisplay = document.getElementById('count');

let cafes = [];
const RENDER_LIMIT = 50;
let lastFilteredCafes = [];
let currentIndex = 0;
let isLoading = false;
let timeoutId = null;

// 1. Data Generation
const cafeNames = ["Brew & Bloom", "The Cozy Corner", "Mochaccino Magic", "The Daily Grind", "Espresso Yourself", "The Gilded Mug", "Bean There, Done That", "Wanderlust Cafe", "Sunrise Sips", "Urban Roast", "The Happy Mug", "Starlight Cafe", "The Velvet Bean", "Crimson Cup"];
const types = ["cafe", "bakery", "restaurant", "brunch", "dessert"];
const features = ["free-wifi", "dog-friendly", "outdoor-seating", "reservations", "live-music", "vegan-options", "gluten-free", "family-friendly", "24-hours", "parking-lot", "takeout", "delivery", "happy-hour"];
const locations = ["Downtown", "Uptown", "Midtown", "Northside", "Southside", "West End", "East Village", "Financial District"];
const descriptions = ["A cozy spot with great coffee and pastries.", "Perfect for a quick bite or a long chat.", "Serves classic brunch with a modern twist.", "Known for its delicious desserts and friendly staff.", "A vibrant space with excellent music and atmosphere.", "Great for working remotely with ample power outlets.", "A family-friendly spot with a great kids' menu.", "Perfect for a romantic dinner with a view.", "Offers a wide variety of freshly baked goods.", "A lively spot for an evening out with friends."];

function generateCafes(count) {
    const generatedData = [];
    for (let i = 0; i < count; i++) {
        const type = types[Math.floor(Math.random() * types.length)];
        const featureCount = Math.floor(Math.random() * 4);
        const selectedFeatures = new Set();
        while (selectedFeatures.size < featureCount) {
            selectedFeatures.add(features[Math.floor(Math.random() * features.length)]);
        }

        // Add correct price data for the filter
        const priceMap = ["$", "$$", "$$$", "$$$$"];
        const priceIndex = Math.floor(Math.random() * 4);

        generatedData.push({
            id: i,
            name: cafeNames[Math.floor(Math.random() * cafeNames.length)] + " " + (i + 1),
            type: type,
            tags: [type, ...Array.from(selectedFeatures)],
            location: locations[Math.floor(Math.random() * locations.length)],
            rating: (Math.random() * 2) + 3, // 3.0 to 5.0
            reviews: Math.floor(Math.random() * 2000) + 50,
            price: priceMap[priceIndex],
            features: Array.from(selectedFeatures),
            open: Math.random() < 0.7, // 70% chance of being open
            distance: (Math.random() * 10) + 0.5, // 0.5 to 10.5 km
            image: `https://loremflickr.com/320/240/${type},food?random=${i}`,
            description: descriptions[Math.floor(Math.random() * descriptions.length)]
        });
    }
    return generatedData;
}

// 2. Rendering
function renderCafes(cafeList, append = false) {
    if (!append) {
        gridContainer.innerHTML = '';
        currentIndex = 0;
    }

    const fragment = document.createDocumentFragment();
    const cafesToRender = cafeList.slice(currentIndex, currentIndex + RENDER_LIMIT);

    cafesToRender.forEach(cafe => {
        const card = document.createElement('div');
        card.className = 'card';

        // Map internal feature names to display names for badges
        const featureDisplayNames = {
            'free-wifi': '📶 WiFi',
            'dog-friendly': '🐕 Pet Friendly',
            'outdoor-seating': '🌿 Outdoor',
            'reservations': 'Reservations',
            'live-music': 'Live Music',
            'vegan-options': '🌱 Vegan Options',
            'gluten-free': 'Gluten-Free',
            'family-friendly': 'Family-Friendly',
            '24-hours': '24 Hours',
            'parking-lot': 'Parking Lot',
            'takeout': 'Takeout',
            'delivery': 'Delivery',
            'happy-hour': 'Happy Hour'
        };

        const priceDisplayNames = {
            '$$$': '₹₹₹',
            '$$': '₹₹',
            '$': '₹'
        };
        
        // Use price mapping from HTML
        const displayPrice = priceDisplayNames[cafe.price] || cafe.price;

        card.innerHTML = `
            <div class="card__image" style="background-image: url('${cafe.image}');"></div>
            <div class="card__content">
                <h3 class="card__title">${cafe.name}</h3>
                <div class="card__details">
                    <span class="card__rating">⭐ ${cafe.rating.toFixed(1)} (${cafe.reviews} reviews)</span>
                    <span class="card__distance">${cafe.distance.toFixed(1)} km</span>
                </div>
                <div class="card__status-price">
                    <span class="card__status ${cafe.open ? 'open' : 'closed'}">${cafe.open ? 'Open now' : 'Closed'}</span>
                    <span class="card__price">${displayPrice}</span>
                </div>
                <div class="card__badges">
                    <span class="badge badge--type">${cafe.type}</span>
                    ${cafe.features.map(f => `<span class="badge badge--feature">${featureDisplayNames[f] || f}</span>`).join('')}
                </div>
                <p class="card__description">${cafe.description}</p>
            </div>
        `;
        fragment.appendChild(card);
    });

    gridContainer.appendChild(fragment);
    currentIndex += RENDER_LIMIT;
    isLoading = false;
}

function updateUI(filteredCafes) {
    countDisplay.textContent = filteredCafes.length;
    if (filteredCafes.length === 0) {
        emptyContainer.style.display = 'block';
    } else {
        emptyContainer.style.display = 'none';
    }
}

// 3. Filtering and Sorting
function getActiveFilters() {
    const activeTypes = Array.from(typeChips).filter(chip => chip.classList.contains('active')).map(chip => chip.dataset.type).filter(t => t !== 'all');
    const activePrices = Array.from(priceChips).filter(chip => chip.classList.contains('active')).map(chip => {
      // Correctly map data-price to internal price representation ($)
      if (chip.dataset.price === '1') return '$';
      if (chip.dataset.price === '2') return '$$';
      if (chip.dataset.price === '3') return '$$$';
      return '';
    }).filter(p => p !== '');
    
    const activeFeatures = Array.from(featureTags).filter(tag => tag.classList.contains('active')).map(tag => tag.dataset.feature);

    return {
        query: qInput.value.toLowerCase(),
        types: activeTypes,
        minRating: parseFloat(minRatingSelect.value),
        maxDistance: parseFloat(distanceSlider.value),
        openNow: openNowCheckbox.checked,
        prices: activePrices,
        features: activeFeatures
    };
}

function applyFiltersAndSort() {
    const filters = getActiveFilters();
    let filteredCafes = cafes.filter(cafe => {
        const matchesQuery = cafe.name.toLowerCase().includes(filters.query) || cafe.description.toLowerCase().includes(filters.query) || cafe.type.toLowerCase().includes(filters.query);
        const matchesType = filters.types.length === 0 || filters.types.includes(cafe.type);
        const matchesRating = cafe.rating >= filters.minRating;
        const matchesDistance = cafe.distance <= filters.maxDistance;
        const matchesOpen = !filters.openNow || cafe.open;
        const matchesPrice = filters.prices.length === 0 || filters.prices.includes(cafe.price);
        const matchesFeatures = filters.features.length === 0 || filters.features.every(feature => cafe.features.includes(feature.replace('wifi', 'free-wifi').replace('outdoor', 'outdoor-seating').replace('pet', 'dog-friendly').replace('vegan', 'vegan-options')));

        return matchesQuery && matchesType && matchesRating && matchesDistance && matchesOpen && matchesPrice && matchesFeatures;
    });

    // Sorting
    const sortBy = sortBySelect.value;
    switch (sortBy) {
        case 'rating':
            filteredCafes.sort((a, b) => b.rating - a.rating);
            break;
        case 'distance':
            filteredCafes.sort((a, b) => a.distance - b.distance);
            break;
        case 'reviews':
            filteredCafes.sort((a, b) => b.reviews - a.reviews);
            break;
        case 'name':
            filteredCafes.sort((a, b) => a.name.localeCompare(b.name));
            break;
    }
    
    lastFilteredCafes = filteredCafes;
    updateUI(lastFilteredCafes);
    renderCafes(lastFilteredCafes);
}

// 4. Event Listeners
qInput.addEventListener('input', () => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(applyFiltersAndSort, 300);
});

clearBtn.addEventListener('click', () => {
    qInput.value = '';
    applyFiltersAndSort();
});

minRatingSelect.addEventListener('change', applyFiltersAndSort);
sortBySelect.addEventListener('change', applyFiltersAndSort);
openNowCheckbox.addEventListener('change', applyFiltersAndSort);

distanceSlider.addEventListener('input', () => {
    distValSpan.textContent = distanceSlider.value;
});
distanceSlider.addEventListener('change', applyFiltersAndSort);

typeChips.forEach(chip => {
    chip.addEventListener('click', () => {
        typeChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        applyFiltersAndSort();
    });
});

priceChips.forEach(chip => {
    chip.addEventListener('click', () => {
        chip.classList.toggle('active');
        applyFiltersAndSort();
    });
});

featureTags.forEach(tag => {
    tag.addEventListener('click', () => {
        tag.classList.toggle('active');
        applyFiltersAndSort();
    });
});

// Infinite scrolling for efficient rendering
window.addEventListener('scroll', () => {
    if (isLoading) return;
    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
    if (scrollTop + clientHeight >= scrollHeight - 50) {
        if (currentIndex < lastFilteredCafes.length) {
            isLoading = true;
            renderCafes(lastFilteredCafes, true);
        }
    }
});

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    cafes = generateCafes(1000);
    applyFiltersAndSort();
});