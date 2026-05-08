const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get("token");

function notify(message, type = "info") {
    if (typeof showToast === "function") {
        showToast(message, type);
    } else {
        alert(message);
    }
}

if (!token) {
    notify("Invalid or expired reset link. Please request a new password reset link.", "error");

    setTimeout(() => {
        window.location.href = "forgot-password.html";
    }, 1200);
}

const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");
const resetForm = document.getElementById("resetPasswordForm");
const submitBtn = document.getElementById("submitBtn");
const btnText = document.getElementById("btnText");
const btnSpinner = document.getElementById("btnSpinner");

function validatePassword(pw) {
    return {
        length: pw.length >= 8,
        upperLower: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
        number: /[0-9]/.test(pw),
        special: /[!@#$%^&*(),.?":{}|<> ]/.test(pw)
    };
}

password.addEventListener("input", () => {
    const res = validatePassword(password.value);

    document.getElementById("req-length").className = res.length ? "met" : "not-met";
    document.getElementById("req-upper").className = res.upperLower ? "met" : "not-met";
    document.getElementById("req-number").className = res.number ? "met" : "not-met";
    document.getElementById("req-special").className = res.special ? "met" : "not-met";
});

resetForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const pwStatus = validatePassword(password.value);
    const isAllMet = Object.values(pwStatus).every(v => v === true);

    if (!isAllMet) {
        notify("Please fulfill all password requirements.", "warning");
        return;
    }

    if (password.value !== confirmPassword.value) {
        notify("Passwords do not match.", "warning");
        return;
    }

    const payload = {
        Token: token,
        NewPassword: password.value,
        ConfirmPassword: confirmPassword.value
    };

    submitBtn.disabled = true;
    btnSpinner.classList.remove("d-none");
    btnText.textContent = "Updating...";

    try {
        const response = await fetch("https://localhost:7007/api/UserAuth/reset-password", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            notify("Your password has been updated successfully. Redirecting to login page.", "success");

            setTimeout(() => {
                window.location.href = "log.html";
            }, 1200);

            return;
        }

        let errorMessage = "Failed to update password. Please request a new reset link.";

        try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorData.error || JSON.stringify(errorData);
        } catch {
            const text = await response.text();
            if (text) errorMessage = text;
        }

        notify(errorMessage, "error");

    } catch (error) {
        console.error("Connection Error:", error);
        notify("Could not connect to the server. Please check if the backend is running.", "error");

    } finally {
        submitBtn.disabled = false;
        btnSpinner.classList.add("d-none");
        btnText.textContent = "Update Password";
    }
});