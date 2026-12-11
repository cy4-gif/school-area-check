
const API_URL = 'https://script.google.com/macros/s/AKfycbxwkfbzbQ4q-QsG8trQFmgTnJXJkXw_3C4DTu6PWUNHITkIPfozXdh5y2BkfOmsBAt_/exec';

// เริ่มต้นระบบ Admin Dashboard
document.addEventListener('DOMContentLoaded', () => {
    initializeAdmin();
    
    const logoutButton = document.getElementById('logoutButton');

    if (logoutButton) {
        logoutButton.addEventListener('click', logoutAdmin);
    }
});

// อ่าน Token จาก Session
function getAdminToken() {
    return sessionStorage.getItem('admin_token');
}

// เริ่มต้นตรวจสอบสิทธิ์แอดมิน
async function initializeAdmin() {
    const token = getAdminToken();

    if (!token) {
        redirectToLogin();
        return;
    }

    updateText('sessionStatus', 'กำลังตรวจสอบสิทธิ์...');
    updateText('sessionUser', 'กำลังโหลดข้อมูล...');
    updateText('adminUsername', 'กำลังตรวจสอบ...');

    try {
        const result = await sendRequest({
            action: 'verify',
            token: token
        });

        if (!result.success) {
            throw new Error(result.message || 'Session หมดอายุ');
        }

        // รองรับข้อมูลแอดมินจาก API
        const admin = result.admin || result.data || {};

        let savedAdmin = {};

        try {
            savedAdmin = JSON.parse(
                sessionStorage.getItem('admin_info') || '{}'
            );
        } catch (error) {
            savedAdmin = {};
        }

        const adminInfo = {
            ...savedAdmin,
            ...admin
        };

        sessionStorage.setItem(
            'admin_info',
            JSON.stringify(adminInfo)
        );

        const username =
            adminInfo.fullname ||
            adminInfo.username ||
            savedAdmin.fullname ||
            savedAdmin.username ||
            'Administrator';

        updateText('adminUsername', username);
        updateText('sessionUser', username);
        updateText('sessionStatus', 'SESSION ACTIVE');

        setStatusColor('sessionStatus', '#35f5a1');

        // โหลดสถิติพื้นที่จาก Google Sheets
        await loadDashboardAreas();

        updateText('apiStatus', 'GOOGLE SHEETS CONNECTED');

    } catch (error) {
        console.error('Admin verification error:', error);

        updateText('sessionStatus', 'SESSION INVALID');
        setStatusColor('sessionStatus', '#ff5577');

        alert('กรุณาเข้าสู่ระบบผู้ดูแลอีกครั้ง');

        sessionStorage.removeItem('admin_token');
        sessionStorage.removeItem('admin_info');

        redirectToLogin();
    }
}

// โหลดข้อมูลพื้นที่จาก Google Sheets
async function loadDashboardAreas() {
    try {
        const result = await sendRequest({
            action: 'getAreas'
        });

        if (!result.success) {
            throw new Error(result.message || 'โหลดข้อมูลพื้นที่ไม่สำเร็จ');
        }

        const areas = Array.isArray(result.areas)
            ? result.areas
            : [];

        updateText('totalAreas', areas.length);

        // ยังไม่คำนวณสถานะตรวจสอบ เพราะต้องมีข้อมูลประวัติการตรวจสอบ
        // จากชีตหรือ API สำหรับระบบตรวจสอบพื้นที่ก่อน
        updateText('completedAreas', '--');
        updateText('pendingAreas', '--');
        updateText('uncheckedAreas', '--');

    } catch (error) {
        console.error('Dashboard data error:', error);
        updateText('totalAreas', '--');
        updateText('apiStatus', 'DATABASE CONNECTION ERROR');
    }
}

// ออกจากระบบ
async function logoutAdmin() {
    const button = document.getElementById('logoutButton');
    const token = getAdminToken();

    if (!confirm('คุณต้องการออกจากระบบใช่หรือไม่?')) {
        return;
    }

    if (button) {
        button.disabled = true;
        button.textContent = 'กำลังออกจากระบบ...';
    }

    try {
        if (token) {
            await sendRequest({
                action: 'logout',
                token: token
            });
        }
    } catch (error) {
        console.error('Logout error:', error);
    } finally {
        sessionStorage.removeItem('admin_token');
        sessionStorage.removeItem('admin_info');

        redirectToLogin();
    }
}

// ส่งข้อมูลไปยัง Google Apps Script
async function sendRequest(data) {
    const response = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        throw new Error('ไม่สามารถเชื่อมต่อ Google Apps Script ได้');
    }

    return await response.json();
}

// แสดงข้อความในหน้า Dashboard
function updateText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

// เปลี่ยนสีสถานะ
function setStatusColor(id, color) {
    const element = document.getElementById(id);

    if (element) {
        element.style.color = color;
    }
}

// กลับไปหน้า Login
function redirectToLogin() {
    window.location.replace('login.html');
}
