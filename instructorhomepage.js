const isLocalhost =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.protocol === "file:";

const DEV_MODE = isLocalhost; // Macbook M3 yerel çalışma kontrolü

console.log("DEV MODE:", DEV_MODE);

document.addEventListener("DOMContentLoaded", async function () {

    // ================= 1. TAKVİM MANTIĞI =================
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

    // ================= 2. MODAL YÖNETİMİ =================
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
            modal: document.getElementById("updateAssignmentModal")
        }
    };

    // Merkezi Modal Kurulumu
    function setupModal(modalObj) {
        if(!modalObj.modal) return;
        modalObj.btn?.addEventListener("click", () => {
            modalObj.modal.style.display = "flex";
        });
        modalObj.cancel?.addEventListener("click", () => {
            modalObj.modal.style.display = "none";
        });
    }

    setupModal(modals.class);
    setupModal(modals.assignment);
    setupModal(modals.evaluation);

    // Global Kapatma (Dışarı tıklama)
    window.addEventListener("click", (e) => {
        if (e.target === modals.class.modal) modals.class.modal.style.display = "none";
        if (e.target === modals.assignment.modal) modals.assignment.modal.style.display = "none";
        if (e.target === modals.evaluation.modal) modals.evaluation.modal.style.display = "none";
        if (e.target === modals.update.modal) modals.update.modal.style.display = "none";
    });

    // ================= 3. GRADING WEIGHTS MANTIĞI =================
    const weightGrammar = document.getElementById("weightGrammar");
    const weightVocab = document.getElementById("weightVocab");
    const weightOrg = document.getElementById("weightOrg");
    const weightContent = document.getElementById("weightContent");
    const weightTotalDisplay = document.getElementById("weightTotalDisplay");
    const weightErrorMessage = document.getElementById("weightErrorMessage");
    const saveAssignmentBtn = document.getElementById("saveAssignmentBtn");

    function calculateTotalWeight() {
        if(!weightGrammar) return;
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

    // ================= 4. AUTH + DATA LOAD =================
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

    await fetchHomePageData(token);
});

// ================= 5. API VE RENDER FONKSİYONLARI =================
async function fetchHomePageData(token) {
    try {
        // Dashboard Verileri (Ödevler vb.)
        const dashResponse = await fetch("https://localhost:7007/api/teacher/dashboard", {
            method: "GET",
            headers: { 
                "Authorization": "Bearer " + token, 
                "Content-Type": "application/json" 
            }
        });
        
        if (dashResponse.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (dashResponse.ok) {
            const dashData = await dashResponse.json();
            renderDashboard(dashData);
        }

        // Sınıf Verileri (Sol Menü)
        const classesResponse = await fetch("https://localhost:7007/api/teacher/classes", {
            method: "GET",
            headers: { 
                "Authorization": "Bearer " + token, 
                "Content-Type": "application/json" 
            }
        });

        if (classesResponse.ok) {
            const classesData = await classesResponse.json();
            renderClasses(classesData);
        }

    } catch (error) {
        console.error("API Bağlantı Hatası:", error);
    }
}

function renderDashboard(data) {
    console.log("Dashboard Verileri Geldi:", data);
}

function renderClasses(classesList) {
    console.log("Sınıflar Geldi:", classesList);
}