function showToast(message, type = "info") {

    let container = document.getElementById("toastContainer");

    if (!container) {
        container = document.createElement("div");
        container.id = "toastContainer";
        container.className = "toast-container";

        document.body.appendChild(container);
    }

    const toast = document.createElement("div");

    toast.className = `toast-message ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {

        toast.style.opacity = "0";
        toast.style.transform = "translateX(30px)";
        toast.style.transition = "0.3s ease";

        setTimeout(() => {
            toast.remove();
        }, 300);

    }, 3500);
}

function showConfirm(message, type = "warning") {
    return new Promise((resolve) => {
        const old = document.querySelector(".global-confirm-overlay");
        if (old) old.remove();

        const overlay = document.createElement("div");
        overlay.className = "global-confirm-overlay";

        overlay.innerHTML = `
            <div class="global-confirm-box">
                <h3>Confirmation</h3>
                <p>${message}</p>
                <div class="global-confirm-actions">
                    <button class="confirm-cancel-btn">Cancel</button>
                    <button class="confirm-ok-btn">Confirm</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector(".confirm-cancel-btn").onclick = () => {
            overlay.remove();
            resolve(false);
        };

        overlay.querySelector(".confirm-ok-btn").onclick = () => {
            overlay.remove();
            resolve(true);
        };
    });
}