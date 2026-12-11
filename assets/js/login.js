
// ใส่ URL Google Apps Script Web App ตัวเดิมของคุณ
const API_URL = 'https://script.google.com/macros/s/AKfycbxwkfbzbQ4q-QsG8trQFmgTnJXJkXw_3C4DTu6PWUNHITkIPfozXdh5y2BkfOmsBAt_/exec';

const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');
const loginButton = document.getElementById('loginButton');
const buttonText = document.getElementById('buttonText');
const loginMessage = document.getElementById('loginMessage');

// แสดงหรือซ่อนรหัสผ่าน
togglePassword.addEventListener('click', function () {
    const isPassword = passwordInput.type === 'password';

    passwordInput.type = isPassword ? 'text' : 'password';
    togglePassword.textContent = isPassword ? 'ซ่อน' : 'แสดง';
});

// แสดงข้อความ
function showMessage(message, type) {
    loginMessage.textContent = message;
    loginMessage.className = 'login-message ' + type;
}

// ส่งข้อมูลเข้าสู่ระบบ
loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
        showMessage('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน', 'warning');
        return;
    }

    if (API_URL.includes('ใส่_URL')) {
        showMessage('กรุณาตั้งค่า URL ของ Google Apps Script ก่อน', 'warning');
        return;
    }

    loginButton.disabled = true;
    buttonText.textContent = 'กำลังตรวจสอบ...';
    showMessage('กำลังเชื่อมต่อระบบ...', 'warning');

    try {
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
            throw new Error('HTTP ' + response.status);
        }

        const result = await response.json();

        if (result.success && result.token) {

            // บันทึก Token สำหรับตรวจสอบ Session
            sessionStorage.setItem('admin_token', result.token);

            sessionStorage.setItem(
                'admin_info',
                JSON.stringify(result.admin)
            );

            passwordInput.value = '';

            showMessage(
                'เข้าสู่ระบบสำเร็จ! กำลังเข้าสู่ Dashboard...',
                'success'
            );

            buttonText.textContent = 'เข้าสู่ระบบสำเร็จ';

            // เปลี่ยนไปหน้า Dashboard อัตโนมัติ
            setTimeout(function () {
                window.location.replace('admin.html');
            }, 800);

        } else {
            showMessage(
                result.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
                'error'
            );
        }

    } catch (error) {
        console.error('Login error:', error);

        showMessage(
            'เชื่อมต่อระบบไม่สำเร็จ กรุณาตรวจสอบ URL และการ Deploy',
            'error'
        );

    } finally {
        if (!sessionStorage.getItem('admin_token')) {
            loginButton.disabled = false;
            buttonText.textContent = 'เข้าสู่ระบบ';
        }
    }
});
