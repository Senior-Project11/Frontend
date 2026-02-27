// token ı çekiyoz
const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get('token');

if (!token) {
    alert("Invalid or expired reset link. Please request a new password reset link.");
    window.location.href = "forgot-password.html";
}

const password = document.getElementById('password');
const confirmPassword = document.getElementById('confirmPassword');
const resetForm = document.getElementById('resetPasswordForm');
const submitBtn = document.getElementById('submitBtn');
const btnText = document.getElementById('btnText');
const btnSpinner = document.getElementById('btnSpinner');


function validatePassword(pw) {
    return {
        length: pw.length >= 8,
        upperLower: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
        number: /[0-9]/.test(pw),
        special: /[!@#$%^&*(),.?":{}|<> ]/.test(pw)
    };
}

// şifre gerekinimleri aynı anda karşılandığında çalışır
password.addEventListener('input', () => {
    const res = validatePassword(password.value);
    document.getElementById('req-length').className = res.length ? 'met' : 'not-met';
    document.getElementById('req-upper').className = res.upperLower ? 'met' : 'not-met';
    document.getElementById('req-number').className = res.number ? 'met' : 'not-met';
    document.getElementById('req-special').className = res.special ? 'met' : 'not-met';
});

//backendd bağlantısı
resetForm.addEventListener('submit', async function (e) {
    e.preventDefault();

    const pwStatus = validatePassword(password.value);
    const isAllMet = Object.values(pwStatus).every(v => v === true);

    if (!isAllMet) {
        alert("Please fulfill all password requirements.");
        return;
    }

    if (password.value !== confirmPassword.value) {
        alert("Passwords do not match!");
        return;
    }

    const payload = {
        Token: token, 
        NewPassword: password.value, 
        ConfirmPassword: confirmPassword.value 
    };

    submitBtn.disabled = true;
    btnSpinner.classList.remove('d-none');
    btnText.textContent = 'Updating...';

    try {
        // api isteği
        const response = await fetch('https://localhost:7007/api/UserAuth/reset-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        // yanıt kontrolü
        if (response.ok) {
            alert("Success! Your password has been updated. You are now being redirected to the login page.");
            window.location.href = "log.html"; // Login sayfasına yönlendirme [cite: 2025-11-25]
        } else {
            // hata var mı kontrol eder 
            const errorData = await response.json();
            alert("Error: " + (errorData.message || "Failed to update password. Please request a new reset link."));
        }

    } catch (error) {
        // Sunucu Kontrolü
        console.error("Connection Error:", error);
        alert("Could not connect to the server.");
    } finally {
        submitBtn.disabled = false;
        btnSpinner.classList.add('d-none');
        btnText.textContent = 'Update Password';
    }
});