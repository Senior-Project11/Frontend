const isLocalhost =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.protocol === "file:";

const DEV_MODE = isLocalhost;

console.log("DEV MODE:", DEV_MODE);

document.addEventListener("DOMContentLoaded", async function () {

    // ================= TAKVİM MANTIĞI =================
    const calendar = document.querySelector(".calendar");
    const monthYear = document.getElementById("monthYear");
    const prevBtn = document.getElementById("prevMonth");
    const nextBtn = document.getElementById("nextMonth");

    let currentDate = new Date();

    function renderCalendar() {
        if(!calendar) return; 
        const days = calendar.querySelectorAll(".day");
        days.forEach(day => day.remove());

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const monthNames = [
            "January","February","March","April",
            "May","June","July","August",
            "September","October","November","December"
        ];

        if(monthYear) monthYear.textContent = `${monthNames[month]} ${year}`;

        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 1; i <= daysInMonth; i++) {
            const day = document.createElement("div");
            day.classList.add("day");
            day.textContent = i;
            calendar.appendChild(day);
        }
    }

    prevBtn?.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextBtn?.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    renderCalendar();

    // ================= MODAL YÖNETİMİ =================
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
        },
        update: {
            // Update butonları dinamik olduğu için açma işlemini HTML içindeki onclick hallediyor
            modal: document.getElementById("updateAssignmentModal")
        }
    });

    // Modal açma/kapama fonksiyonu (Garantili yöntem)
    function bindModalEvents(m) {
        m.btn?.addEventListener("click", () => { if(m.modal) m.modal.style.display = "flex"; });
        m.cancel?.addEventListener("click", () => { if(m.modal) m.modal.style.display = "none"; });
    }

    bindModalEvents(modals.class);
    bindModalEvents(modals.assignment);
    bindModalEvents(modals.evaluation);

    // Modal dışı tıklama kontrolü
    window.addEventListener("click", function (e) {
        if (e.target === modals.class.modal) modals.class.modal.style.display = "none";
        if (e.target === modals.assignment.modal) modals.assignment.modal.style.display = "none";
        if (e.target === modals.evaluation?.modal) modals.evaluation.modal.style.display = "none";
        if (e.target === modals.update.modal) modals.update.modal.style.display = "none";
    });

    // ================= GRADING WEIGHTS MANTIĞI =================
    const weightGrammar = document.getElementById("weightGrammar");
    const weightVocab = document.getElementById("weightVocab");
    const weightOrg = document.getElementById("weightOrg");
    const weightContent = document.getElementById("weightContent");
    const weightTotalDisplay = document.getElementById("weightTotalDisplay");
    const weightErrorMessage = document.getElementById("weightErrorMessage");
    const saveAssignmentBtn = document.getElementById("saveAssignmentBtn");

    function calculateTotalWeight() {
        const g = parseInt(weightGrammar.value) || 0;
        const v = parseInt(weightVocab.value) || 0;
        const o = parseInt(weightOrg.value) || 0;
        const c = parseInt(weightContent.value) || 0;
        const total = g + v + o + c;

        if(weightTotalDisplay) weightTotalDisplay.textContent = `Total: ${total}%`;

        if (total === 100) {
            if(weightTotalDisplay) weightTotalDisplay.style.color = "#1A1F51"; 
            if(weightErrorMessage) weightErrorMessage.style.display = "none"; 
            if(saveAssignmentBtn) {
                saveAssignmentBtn.disabled = false;
                saveAssignmentBtn.style.opacity = "1";
                saveAssignmentBtn.style.cursor = "pointer";
            }
        } else {
            if(weightTotalDisplay) weightTotalDisplay.style.color = "red"; 
            if(weightErrorMessage) weightErrorMessage.style.display = "block"; 
            if(saveAssignmentBtn) {
                saveAssignmentBtn.disabled = true;
                saveAssignmentBtn.style.opacity = "0.5";
                saveAssignmentBtn.style.cursor = "not-allowed";
            }
        }
    }

    [weightGrammar, weightVocab, weightOrg, weightContent].forEach(el => {
        el?.addEventListener("input", calculateTotalWeight);
    });

    // ================= AUTH + DATA LOAD (ENDPOINTS) =================
    const token = localStorage.getItem("token");

    if (!token && !DEV_MODE) {
        alert("Oturum bulunamadı, lütfen giriş yapın.");
        window.location.href = "login.html";
        return;
    }

    if (DEV_MODE) {
        console.log("DEV ortamı — backend çağrısı yapılmadı");
        renderDashboard({ fullName: "Dev Instructor" });
        return;
    }

    await fetchInstructorData(token);
});

// Senin orijinal API fonksiyonun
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
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) throw new Error("Veri çekilemedi.");
        const data = await response.json();
        renderDashboard(data);

    } catch (error) {
        console.error("Hata:", error);
    }
}

function renderDashboard(data) {
    if (data.fullName) {
        console.log("Hoş geldin, " + data.fullName);
    }
    // Burada gelen data ile HTML'i manipüle eden kodların devam edebilir
}