
// ==========================================
// SCHOOL AREA SYSTEM
// ADMIN DASHBOARD JAVASCRIPT
// ==========================================

const API_URL = 'https://script.google.com/macros/s/AKfycbxwkfbzbQ4q-QsG8trQFmgTnJXJkXw_3C4DTu6PWUNHITkIPfozXdh5y2BkfOmsBAt_/exec';

let jsonpCounter = 0;

// ==========================================
// INITIALIZE
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    initializeAdmin();

    document.getElementById('logoutButton')
        ?.addEventListener('click', logoutAdmin);

});

// ==========================================
// GET ADMIN TOKEN
// ==========================================

function getAdminToken() {
    return sessionStorage.getItem('admin_token');
}

// ==========================================
// POST REQUEST
// ใช้สำหรับ login / verify / logout
// ==========================================

async function sendPostRequest(data) {

    const response = await fetch(API_URL, {

        method: 'POST',

        redirect: 'follow',

        headers: {
            'Content-Type': 'text/plain;charset=utf-8'
        },

        body: JSON.stringify(data)

    });

    if (!response.ok) {
        throw new Error('HTTP ERROR ' + response.status);
    }

    return await response.json();

}

// ==========================================
// JSONP REQUEST
// ใช้สำหรับอ่านข้อมูลพื้นที่
// ==========================================

function sendJsonpRequest(action) {

    return new Promise((resolve, reject) => {

        const callbackName =
            'adminAreaCallback_' + Date.now() + '_' + (++jsonpCounter);

        const script = document.createElement('script');

        let finished = false;

        const timeout = setTimeout(() => {

            if (!finish()) return;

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
                    result?.message || 'โหลดข้อมูลพื้นที่ไม่สำเร็จ'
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
// INITIALIZE ADMIN
// ==========================================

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

        const result = await sendPostRequest({

            action: 'verify',

            token: token

        });

        if (!result || result.success !== true) {

            throw new Error(
                result?.message || 'Session หมดอายุ'
            );

        }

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
            'Administrator';

        updateText('adminUsername', username);
        updateText('sessionUser', username);
        updateText('sessionStatus', 'SESSION ACTIVE');

        setStatusColor('sessionStatus', '#35f5a1');

        // โหลดข้อมูล Dashboard
        await loadDashboardAreas();

    } catch (error) {

        console.error('ADMIN VERIFICATION ERROR:', error);

        updateText('sessionStatus', 'SESSION INVALID');

        setStatusColor('sessionStatus', '#ff5577');

        alert(
            'ไม่สามารถตรวจสอบสิทธิ์ได้ กรุณาเข้าสู่ระบบอีกครั้ง'
        );

        sessionStorage.removeItem('admin_token');
        sessionStorage.removeItem('admin_info');

        redirectToLogin();

    }

}

// ==========================================
// LOAD DASHBOARD AREAS
// ==========================================

async function loadDashboardAreas() {

    updateText('apiStatus', 'CONNECTING GOOGLE SHEETS');

    setStatusColor('apiStatus', '#f5b942');

    try {

        const result = await sendJsonpRequest('getAreas');

        const areas = Array.isArray(result.areas)
            ? result.areas
            : [];

        updateText('totalAreas', areas.length);

        // ยังไม่มี API ประวัติการตรวจสอบ
        updateText('completedAreas', '--');
        updateText('pendingAreas', '--');
        updateText('uncheckedAreas', '--');

        updateText('apiStatus', 'GOOGLE SHEETS CONNECTED');

        setStatusColor('apiStatus', '#35f5a1');

        console.log('DASHBOARD AREAS:', areas);

    } catch (error) {

        console.error('DASHBOARD DATA ERROR:', error);

        updateText('totalAreas', '--');
        updateText('completedAreas', '--');
        updateText('pendingAreas', '--');
        updateText('uncheckedAreas', '--');

        updateText('apiStatus', 'DATABASE CONNECTION ERROR');

        setStatusColor('apiStatus', '#ff5577');

        // ไม่ลบ Token เพราะการโหลดข้อมูลพื้นที่ล้มเหลว
        // ไม่ได้หมายความว่า Session ของแอดมินหมดอายุ

    }

}

// ==========================================
// LOGOUT ADMIN
// ==========================================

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

            await sendPostRequest({

                action: 'logout',

                token: token

            });

        }

    } catch (error) {

        console.error('LOGOUT ERROR:', error);

    } finally {

        sessionStorage.removeItem('admin_token');

        sessionStorage.removeItem('admin_info');

        redirectToLogin();

    }

}

// ==========================================
// UPDATE TEXT
// ==========================================

function updateText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    }

}

// ==========================================
// SET STATUS COLOR
// ==========================================

function setStatusColor(id, color) {

    const element = document.getElementById(id);

    if (element) {

        element.style.color = color;

    }

}

// ==========================================
// REDIRECT LOGIN
// ==========================================

function redirectToLogin() {

    window.location.replace('./login.html');

}

// ==========================================
// SYSTEM READY
// ==========================================

console.log('SCHOOL AREA SYSTEM - ADMIN READY');
