document.addEventListener("DOMContentLoaded", async function () {
    // --- 1. TAKVİM MANTIĞI ---
    const calendar = document.querySelector(".calendar");
    const monthYear = document.getElementById("monthYear");
    const prevBtn = document.getElementById("prevMonth");
    const nextBtn = document.getElementById("nextMonth");

    let currentDate = new Date();

    function renderCalendar() {
        const days = calendar.querySelectorAll(".day");
        days.forEach(day => day.remove());

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const monthNames = [
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
        ];

        monthYear.textContent = `${monthNames[month]} ${year}`;
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 1; i <= daysInMonth; i++) {
            const day = document.createElement("div");
            day.classList.add("day");
            day.textContent = i;
            calendar.appendChild(day);
        }
    }

    if (prevBtn && nextBtn) {
        prevBtn.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
        nextBtn.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });
    }
    renderCalendar();

    // --- 2. MODAL (PENCERE) KONTROLLERİ ---
    const modals = {
        class: {
            btn: document.getElementById("openCreateClass"),
            modal: document.getElementById("createClassModal"),
            cancel: document.getElementById("cancelModal")
        },
        assignment: {
            btn: document.getElementById("openCreateAssignment"),
            modal: document.getElementById("createAssignmentModal"),
            cancel: document.getElementById("cancelAssignmentModal")
        },
        evaluation: {
            btn: document.getElementById("openEvaluationModal"),
            modal: document.getElementById("evaluationModal"),
            cancel: document.getElementById("cancelEvalModal")
        }
    };

    // Modal açma ve kapama olaylarını bağla
    Object.values(modals).forEach(item => {
        if (item.btn) {
            item.btn.addEventListener("click", () => item.modal.style.display = "flex");
        }
        if (item.cancel) {
            item.cancel.addEventListener("click", () => item.modal.style.display = "none");
        }
    });

    // Dışarıya tıklandığında tüm açık modalları kapat (Tek bir event listener yeterli)
    window.addEventListener("click", (e) => {
        Object.values(modals).forEach(item => {
            if (e.target === item.modal) {
                item.modal.style.display = "none";
            }
        });
    });

    // --- 3. BACKEND ENTEGRASYONU ---
    const token = localStorage.getItem("token");

    if (!token) {
        alert("Oturum bulunamadı, lütfen giriş yapın.");
        window.location.href = "login.html";
        return;
    }

    await fetchInstructorData(token);
});

async function fetchInstructorData(token) {
    try {
        const response = await fetch("https://localhost:7007/api/teacher/teacher%20home%20page", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token,
                "Content-Type": "application/json"
            }
        });

        if (response.status === 401) {
            alert("Oturum süresi dolmuş.");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) throw new Error("Veri çekilemedi.");

        const data = await response.json();
        console.log("Backend Verisi:", data);
        renderDashboard(data);

    } catch (error) {
        console.error("Hata:", error);
    }
}

function renderDashboard(data) {
    if (data.fullName) {
        console.log("Hoş geldin, " + data.fullName);
        // İleride buraya profil ismini sayfaya basacak kodları ekleyebiliriz
    }
}