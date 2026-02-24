document.addEventListener("DOMContentLoaded", function () {

    /* Takvim sistemi */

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
            "January", "February", "March", "April",
            "May", "June", "July", "August",
            "September", "October", "November", "December"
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

    prevBtn.addEventListener("click", function () {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextBtn.addEventListener("click", function () {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    renderCalendar();

    /* Create Class Modal */

    const openBtn = document.getElementById("openCreateClass");
    const modal = document.getElementById("createClassModal");
    const cancelBtn = document.getElementById("cancelModal");

    if (openBtn) {
        openBtn.addEventListener("click", function () {
            modal.style.display = "flex";
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener("click", function () {
            modal.style.display = "none";
        });
    }

    window.addEventListener("click", function (e) {
        if (e.target === modal) {
            modal.style.display = "none";
        }
    });

    /* Create Assignment Modal */

    const openAssignmentBtn = document.getElementById("openCreateAssignment");
    const assignmentModal = document.getElementById("createAssignmentModal");
    const cancelAssignmentBtn = document.getElementById("cancelAssignmentModal");

    if (openAssignmentBtn) {
        openAssignmentBtn.addEventListener("click", function () {
            assignmentModal.style.display = "flex";
        });
    }

    if (cancelAssignmentBtn) {
        cancelAssignmentBtn.addEventListener("click", function () {
            assignmentModal.style.display = "none";
        });
    }

    window.addEventListener("click", function (e) {
        if (e.target === assignmentModal) {
            assignmentModal.style.display = "none";
        }
    });

    /* Evaluation Modal */

    const openEvalBtn = document.getElementById("openEvaluationModal");
    const evalModal = document.getElementById("evaluationModal");
    const cancelEvalBtn = document.getElementById("cancelEvalModal");

    if (openEvalBtn) {
        openEvalBtn.addEventListener("click", function () {
            evalModal.style.display = "flex";
        });
    }

    if (cancelEvalBtn) {
        cancelEvalBtn.addEventListener("click", function () {
            evalModal.style.display = "none";
        });
    }

    window.addEventListener("click", function (e) {
        if (e.target === evalModal) {
            evalModal.style.display = "none";
        }
    });
});


/* Backend bağlantı kısmı */

document.addEventListener("DOMContentLoaded", async () => {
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

    const sidebar = document.querySelector(".sidebar");

    if (data.fullName) {
        console.log("Hoş geldin, " + data.fullName);
    }
}