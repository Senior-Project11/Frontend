document.getElementById('forgotPasswordForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    // form elementleri
    const emailInput = document.getElementById('email');
    const submitBtn = document.getElementById('submitBtn');
    const btnText = document.getElementById('btnText');
    const btnSpinner = document.getElementById('btnSpinner');
    
    const emailValue = emailInput.value.trim();

    if (!emailValue) {
        alert("Please enter your email address.");
        emailInput.focus();
        return;
    }

    //  gerçekten mail adresi mi giriyor diye kontrol yapıyoz
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(emailValue)) {
        alert("Please enter a valid email address format.");
        emailInput.focus();
        return;
    }

    const formData = {
        Email: emailValue
    };

    // loading yapılıyor kullanıcı görmesi için
    submitBtn.disabled = true;
    btnSpinner.classList.remove('d-none');
    btnText.textContent = 'Sending...';

    try {
        // api isteidği gönderiyoz endpointle
        const response = await fetch('https://localhost:7007/api/UserAuth/forgot-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        // fata kontrolü 
        if (response.ok) {
            alert("Success! If an account exists for this email, a reset link has been sent.");
            emailInput.value = ""; // Formu temizle
        } else {
            const errorData = await response.json();
            alert("Error: " + (errorData.message || "Something went wrong. Please try again later."));
        }

    } catch (error) {
        console.error("Connection Error:", error);
        alert("Could not connect to the server. Please check if the backend is running.");
    } finally {
        submitBtn.disabled = false;
        btnSpinner.classList.add('d-none');
        btnText.textContent = 'Send Reset Link';
    }
});