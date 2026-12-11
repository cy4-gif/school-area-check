```javascript
// ==========================================
// SCHOOL AREA SYSTEM
// ADMIN LOGIN JAVASCRIPT
// ==========================================

// Google Apps Script Web App URL
const API_URL = 'https://script.google.com/macros/s/AKfycbxwkfbzbQ4q-QsG8trQFmgTnJXJkXw_3C4DTu6PWUNHITkIPfozXdh5y2BkfOmsBAt_/exec';

// ==========================================
// ELEMENTS
// ==========================================

const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');
const loginButton = document.getElementById('loginButton');
const buttonText = document.getElementById('buttonText');
const loginMessage = document.getElementById('loginMessage');

// ==========================================
// CHECK ELEMENTS
// ==========================================

if (
    !loginForm ||
    !usernameInput ||
    !passwordInput ||
    !loginButton ||
    !buttonText ||
    !loginMessage
) {
    console.error('ไม่พบองค์ประกอบของหน้า Login กรุณาตรวจสอบ login.html');
}

// ==========================================
// SHOW / HIDE PASSWORD
// ==========================================

if (togglePassword && passwordInput) {

    togglePassword.addEventListener('click', function () {

        const isPassword = passwordInput.type === 'password';

        passwordInput.type = isPassword ? 'text' : 'password';

        togglePassword.textContent = isPassword ? 'ซ่อน' : 'แสดง';

    });

}

// ==========================================
// SHOW MESSAGE
// ==========================================

function showMessage(message, type) {

    if (!loginMessage) return;

    loginMessage.textContent = message;

    loginMessage.className = 'login-message ' + type;

}

// ==========================================
// LOGIN BUTTON LOADING
// ==========================================

function setLoading(isLoading) {

    if (!loginButton || !buttonText) return;

    loginButton.disabled = isLoading;

    buttonText.textContent = isLoading
        ? 'กำลังตรวจสอบ...'
        : 'เข้าสู่ระบบ';

}

// ==========================================
// SEND LOGIN REQUEST
// ==========================================

async function sendLoginRequest(username, password) {

    const response = await fetch(API_URL, {

        method: 'POST',

        redirect: 'follow',

        headers: {
            'Content-Type': 'text/plain;charset=utf-8'
        },

        body: JSON.stringify({

            action: 'login',

            username: username,

            password: password

        })

    });

    if (!response.ok) {

        throw new Error('HTTP ERROR: ' + response.status);

    }

    return await response.json();

}

// ==========================================
// LOGIN
// ==========================================

if (loginForm) {

    loginForm.addEventListener('submit', async function (event) {

        event.preventDefault();

        const username = usernameInput.value.trim();

        const password = passwordInput.value;

        // ตรวจสอบข้อมูล
        if (!username || !password) {

            showMessage(
                'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน',
                'warning'
            );

            return;

        }

        // ตรวจสอบ URL
        if (!API_URL.startsWith('https://script.google.com/')) {

            showMessage(
                'กรุณาตรวจสอบ URL ของ Google Apps Script',
                'warning'
            );

            return;

        }

        // เริ่มโหลด
        setLoading(true);

        showMessage(
            'กำลังเชื่อมต่อระบบ...',
            'warning'
        );

        try {

            // ส่งข้อมูลไป Google Apps Script
            const result = await sendLoginRequest(
                username,
                password
            );

            console.log('Login response:', result);

            // ตรวจสอบผลลัพธ์
            if (
                result &&
                result.success === true &&
                result.token
            ) {

                // บันทึก Token
                sessionStorage.setItem(
                    'admin_token',
                    result.token
                );

                // บันทึกข้อมูลผู้ดูแลระบบ
                sessionStorage.setItem(
                    'admin_info',
                    JSON.stringify(result.admin || {})
                );

                // ล้างช่องรหัสผ่าน
                passwordInput.value = '';

                showMessage(
                    'เข้าสู่ระบบสำเร็จ! กำลังเข้าสู่ Dashboard...',
                    'success'
                );

                buttonText.textContent = 'เข้าสู่ระบบสำเร็จ';

                // ไปยังหน้า Dashboard
                window.setTimeout(function () {

                    window.location.replace('./admin.html');

                }, 800);

            } else {

                // ล้างข้อมูล Session เก่ากรณีเข้าสู่ระบบไม่สำเร็จ
                sessionStorage.removeItem('admin_token');
                sessionStorage.removeItem('admin_info');

                showMessage(
                    result && result.message
                        ? result.message
                        : 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
                    'error'
                );

                setLoading(false);

            }

        } catch (error) {

            console.error('LOGIN ERROR:', error);

            showMessage(
                'เชื่อมต่อระบบไม่สำเร็จ กรุณาตรวจสอบการ Deploy Google Apps Script และการเชื่อมต่ออินเทอร์เน็ต',
                'error'
            );

            setLoading(false);

        }

    });

}

console.log('SCHOOL AREA LOGIN SYSTEM READY');
```
