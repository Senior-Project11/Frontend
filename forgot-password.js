document.getElementById("forgotPasswordForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const emailInput = document.getElementById("email");
    const submitBtn = document.getElementById("submitBtn");
    const btnText = document.getElementById("btnText");
    const btnSpinner = document.getElementById("btnSpinner");

    const emailValue = emailInput.value.trim();

    if (!emailValue) {
        notify("Please enter your email address.", "warning");
        emailInput.focus();
        return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(emailValue)) {
        notify("Please enter a valid email address format.", "warning");
        emailInput.focus();
        return;
    }

    const formData = {
        Email: emailValue
    };

    submitBtn.disabled = true;
    btnSpinner.classList.remove("d-none");
    btnText.textContent = "Sending...";

    try {
        const response = await fetch("https://localhost:7007/api/UserAuth/forgot-password", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            notify("Success! If an account exists for this email, a reset link has been sent.", "success");
            emailInput.value = "";
            return;
        }

        let errorMessage = "Something went wrong. Please try again later.";

        try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorData.error || JSON.stringify(errorData);
        } catch {
            errorMessage = await response.text();
        }

        notify(errorMessage || "Something went wrong. Please try again later.", "error");

    } catch (error) {
        console.error("Connection Error:", error);
        notify("Could not connect to the server. Please check if the backend is running.", "error");

    } finally {
        submitBtn.disabled = false;
        btnSpinner.classList.add("d-none");
        btnText.textContent = "Send Reset Link";
    }
});

function notify(message, type = "info") {
    if (typeof showToast === "function") {
        showToast(message, type);
    } else {
        alert(message);
    }
}