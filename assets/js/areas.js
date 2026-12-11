
// ==========================================
// SCHOOL AREA SYSTEM
// AREAS JAVASCRIPT - JSONP VERSION
// ==========================================

const API_URL = 'https://script.google.com/macros/s/AKfycbxwkfbzbQ4q-QsG8trQFmgTnJXJkXw_3C4DTu6PWUNHITkIPfozXdh5y2BkfOmsBAt_/exec';

let allAreas = [];
let jsonpCounter = 0;

// ==========================================
// INITIALIZE
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    loadAreas();

    document.getElementById('searchInput')
        ?.addEventListener('input', searchAreas);

    document.getElementById('buildingFilter')
        ?.addEventListener('change', searchAreas);

});

// ==========================================
// JSONP REQUEST
// ==========================================

function sendRequest(action) {

    return new Promise((resolve, reject) => {

        const callbackName =
            'schoolAreaCallback_' + Date.now() + '_' + (++jsonpCounter);

        const script = document.createElement('script');

        let finished = false;

        const timeout = setTimeout(() => {
            finish();
            reject(new Error('หมดเวลารอข้อมูลจาก Google Sheets'));
        }, 20000);

        function cleanup() {

            clearTimeout(timeout);

            script.remove();

            try {
                delete window[callbackName];
            } catch (error) {
                window[callbackName] = undefined;
            }

        }

        function finish() {

            if (finished) return false;

            finished = true;

            cleanup();

            return true;

        }

        window[callbackName] = function(result) {

            if (!finish()) return;

            if (!result || result.success !== true) {

                reject(new Error(
                    result?.message || 'ไม่สามารถอ่านข้อมูลได้'
                ));

                return;
            }

            resolve(result);

        };

        script.onerror = function() {

            if (!finish()) return;

            reject(new Error(
                'ไม่สามารถเชื่อมต่อ Google Apps Script ได้'
            ));

        };

        const params = new URLSearchParams({
            action: action,
            callback: callbackName,
            _: Date.now().toString()
        });

        script.src = API_URL + '?' + params.toString();

        script.async = true;

        document.head.appendChild(script);

    });

}

// ==========================================
// LOAD AREAS
// ==========================================

async function loadAreas() {

    const container = document.getElementById('areaGrid');

    const status = document.getElementById('databaseStatus');

    if (!container) return;

    container.innerHTML = `
        <div class="loading-area">
            <div class="loading-spinner"></div>
            <h3>กำลังเชื่อมต่อระบบ</h3>
            <p>กำลังโหลดข้อมูลจาก Google Sheets...</p>
        </div>
    `;

    if (status) {
        status.textContent = '● CONNECTING DATABASE';
        status.style.color = '#f5b942';
    }

    try {

        const result = await sendRequest('getAreas');

        allAreas = Array.isArray(result.areas)
            ? result.areas
            : [];

        updateSummary();

        createBuildingFilter();

        searchAreas();

        if (status) {
            status.textContent = '● DATABASE CONNECTED';
            status.style.color = '#35f5a1';
        }

        console.log('โหลดข้อมูลพื้นที่สำเร็จ:', allAreas);

    } catch (error) {

        console.error('LOAD AREAS ERROR:', error);

        container.innerHTML = `
            <div class="loading-area">
                <h3>ไม่สามารถโหลดข้อมูลได้</h3>
                <p>${escapeHTML(error.message)}</p>
                <button type="button" id="retryLoadButton">
                    ลองอีกครั้ง
                </button>
            </div>
        `;

        document.getElementById('retryLoadButton')
            ?.addEventListener('click', loadAreas);

        if (status) {
            status.textContent = '● CONNECTION ERROR';
            status.style.color = '#ff5577';
        }

        setText('totalAreas', '0');
        setText('totalBuildings', '0');
        setText('showingAreas', '0');

    }

}

// ==========================================
// UPDATE SUMMARY
// ==========================================

function updateSummary() {

    const buildings = [
        ...new Set(
            allAreas
                .map(area => String(area.building || '').trim())
                .filter(Boolean)
        )
    ];

    setText('totalAreas', allAreas.length);
    setText('totalBuildings', buildings.length);

}

// ==========================================
// BUILDING FILTER
// ==========================================

function createBuildingFilter() {

    const filter = document.getElementById('buildingFilter');

    if (!filter) return;

    const selectedValue = filter.value;

    const buildings = [
        ...new Set(
            allAreas
                .map(area => String(area.building || '').trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b, 'th'));

    filter.innerHTML = '';

    const defaultOption = document.createElement('option');

    defaultOption.value = 'all';
    defaultOption.textContent = 'อาคารทั้งหมด';

    filter.appendChild(defaultOption);

    buildings.forEach(building => {

        const option = document.createElement('option');

        option.value = building;
        option.textContent = building;

        filter.appendChild(option);

    });

    if (buildings.includes(selectedValue)) {
        filter.value = selectedValue;
    }

}

// ==========================================
// RENDER AREAS
// ==========================================

function renderAreas(areas) {

    const container = document.getElementById('areaGrid');

    const noResults = document.getElementById('noResults');

    if (!container) return;

    container.innerHTML = '';

    setText('showingAreas', areas.length);

    if (areas.length === 0) {

        if (noResults) {
            noResults.hidden = false;
        }

        return;

    }

    if (noResults) {
        noResults.hidden = true;
    }

    areas.forEach((area, index) => {

        const name = area.area_name || 'ไม่ระบุชื่อพื้นที่';
        const building = area.building || '-';
        const description = area.description || 'ไม่มีรายละเอียด';
        const room = area.responsible_room || '-';
        const imageUrl = getSafeImageUrl(area.image_url);

        const card = document.createElement('article');

        card.className = 'area-card';
        card.dataset.name = name;
        card.dataset.building = building;
        card.dataset.room = room;

        const imageWrapper = document.createElement('div');

        imageWrapper.className = 'area-image image-one';

        if (imageUrl) {

            const image = document.createElement('img');

            image.src = imageUrl;
            image.alt = name;
            image.loading = 'lazy';
            image.style.width = '100%';
            image.style.height = '100%';
            image.style.objectFit = 'cover';

            image.addEventListener('error', () => {
                image.remove();
            });

            imageWrapper.appendChild(image);

        }

        const number = document.createElement('span');

        number.className = 'area-number';
        number.textContent =
            'AREA ' + String(index + 1).padStart(3, '0');

        const symbol = document.createElement('span');

        symbol.className = 'area-symbol';
        symbol.textContent = '⌖';

        imageWrapper.append(number, symbol);

        const content = document.createElement('div');

        content.className = 'area-content';

        const category = document.createElement('span');

        category.className = 'area-category';
        category.textContent = 'SCHOOL AREA';

        const heading = document.createElement('h3');

        heading.textContent = name;

        const detail = document.createElement('p');

        detail.textContent = description;

        const details = document.createElement('div');

        details.className = 'area-details';

        const buildingInfo = document.createElement('span');

        buildingInfo.textContent = '⌂ ' + building;

        const roomInfo = document.createElement('span');

        roomInfo.textContent = '◈ ' + room;

        details.append(buildingInfo, roomInfo);

        content.append(
            category,
            heading,
            detail,
            details
        );

        card.append(imageWrapper, content);

        container.appendChild(card);

    });

}

// ==========================================
// SEARCH AREAS
// ==========================================

function searchAreas() {

    const searchInput = document.getElementById('searchInput');

    const buildingFilter = document.getElementById('buildingFilter');

    const keyword = String(searchInput?.value || '')
        .trim()
        .toLowerCase();

    const building = buildingFilter?.value || 'all';

    const filteredAreas = allAreas.filter(area => {

        const name = String(area.area_name || '').toLowerCase();

        const buildingName = String(area.building || '').toLowerCase();

        const room = String(area.responsible_room || '').toLowerCase();

        const description = String(area.description || '').toLowerCase();

        const matchKeyword =
            name.includes(keyword) ||
            buildingName.includes(keyword) ||
            room.includes(keyword) ||
            description.includes(keyword);

        const matchBuilding =
            building === 'all' ||
            String(area.building || '').trim() === building;

        return matchKeyword && matchBuilding;

    });

    renderAreas(filteredAreas);

}

// ==========================================
// SAFE IMAGE URL
// ==========================================

function getSafeImageUrl(url) {

    if (!url) return '';

    try {

        const parsed = new URL(String(url));

        if (parsed.protocol !== 'https:') {
            return '';
        }

        return parsed.href;

    } catch (error) {

        return '';

    }

}

// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(value) {

    return String(value ?? '').replace(/[&<>"']/g, char => ({

        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'

    })[char]);

}

// ==========================================
// UPDATE TEXT
// ==========================================

function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }

}

// ==========================================
// SYSTEM READY
// ==========================================

console.log('SCHOOL AREA SYSTEM - AREAS READY');
