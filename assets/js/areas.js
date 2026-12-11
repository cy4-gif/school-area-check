
const API_URL = 'https://script.google.com/macros/s/AKfycbxwkfbzbQ4q-QsG8trQFmgTnJXJkXw_3C4DTu6PWUNHITkIPfozXdh5y2BkfOmsBAt_/exec';

let allAreas = [];

document.addEventListener('DOMContentLoaded', () => {
    loadAreas();

    document.getElementById('searchInput')
        ?.addEventListener('input', searchAreas);

    document.getElementById('buildingFilter')
        ?.addEventListener('change', searchAreas);
});

// โหลดข้อมูลจาก Google Sheets
async function loadAreas() {
    const container = document.getElementById('areaGrid');
    const status = document.getElementById('databaseStatus');

    if (!container) return;

    container.innerHTML = `
        <div class="loading-area">
            <div class="loading-spinner"></div>
            <p>กำลังโหลดข้อมูลจากฐานข้อมูล...</p>
        </div>
    `;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'getAreas'
            })
        });

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || 'ไม่สามารถอ่านข้อมูลได้');
        }

        allAreas = Array.isArray(result.areas) ? result.areas : [];

        updateSummary();
        createBuildingFilter();
        renderAreas(allAreas);

        if (status) {
            status.textContent = '● DATABASE CONNECTED';
            status.style.color = '#35f5a1';
        }

    } catch (error) {
        console.error('Load areas error:', error);

        container.innerHTML = `
            <div class="loading-area">
                <h3>ไม่สามารถโหลดข้อมูลได้</h3>
                <p>${escapeHTML(error.message)}</p>
                <button onclick="loadAreas()">ลองอีกครั้ง</button>
            </div>
        `;

        if (status) {
            status.textContent = '● CONNECTION ERROR';
            status.style.color = '#ff5577';
        }

        document.getElementById('totalAreas').textContent = '0';
        document.getElementById('totalBuildings').textContent = '0';
        document.getElementById('showingAreas').textContent = '0';
    }
}

// อัปเดตตัวเลขสรุป
function updateSummary() {
    const buildings = [
        ...new Set(
            allAreas
                .map(area => String(area.building || '').trim())
                .filter(Boolean)
        )
    ];

    document.getElementById('totalAreas').textContent = allAreas.length;
    document.getElementById('totalBuildings').textContent = buildings.length;
}

// สร้างตัวกรองอาคารจากข้อมูลจริง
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

    filter.innerHTML = '<option value="all">อาคารทั้งหมด</option>';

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

// แสดงรายการพื้นที่
function renderAreas(areas) {
    const container = document.getElementById('areaGrid');
    const noResults = document.getElementById('noResults');

    if (!container) return;

    container.innerHTML = '';

    if (areas.length === 0) {
        noResults.hidden = false;
        document.getElementById('showingAreas').textContent = '0';
        return;
    }

    noResults.hidden = true;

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

        const imageContent = imageUrl
            ? `<img src="${escapeHTML(imageUrl)}"
                    alt="${escapeHTML(name)}"
                    loading="lazy"
                    style="width:100%;height:100%;object-fit:cover;"
                    onerror="this.style.display='none';">`
            : '';

        card.innerHTML = `
            <div class="area-image image-one">
                ${imageContent}
                <span class="area-number">
                    AREA ${String(index + 1).padStart(3, '0')}
                </span>
                <span class="area-symbol">⌖</span>
            </div>

            <div class="area-content">
                <span class="area-category">SCHOOL AREA</span>

                <h3>${escapeHTML(name)}</h3>

                <p>${escapeHTML(description)}</p>

                <div class="area-details">
                    <span>⌂ ${escapeHTML(building)}</span>
                    <span>◈ ${escapeHTML(room)}</span>
                </div>
            </div>
        `;

        container.appendChild(card);
    });

    document.getElementById('showingAreas').textContent = areas.length;
}

// ค้นหาและกรองพื้นที่
function searchAreas() {
    const keyword = document.getElementById('searchInput')
        .value.trim().toLowerCase();

    const building = document.getElementById('buildingFilter').value;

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
            building === 'all' || area.building === building;

        return matchKeyword && matchBuilding;
    });

    renderAreas(filteredAreas);
}

// อนุญาตเฉพาะ URL รูปภาพ HTTPS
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

// ป้องกัน HTML injection
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}
