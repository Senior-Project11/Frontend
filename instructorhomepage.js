// =========================
// GLOBALS & SETTINGS
// =========================
const API_BASE_URL = "https://localhost:7007/api/teacher";
const isLocalhost = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);
const DEV_MODE = isLocalhost && window.location.protocol === "file:"; 
let globalToken = localStorage.getItem("token");

function getAuthHeaders(json = false) {
    const token = localStorage.getItem("token");

    const headers = {
        "Authorization": "Bearer " + token
    };

    if (json) {
        headers["Content-Type"] = "application/json";
    }

    return headers;
}

// Takvim Elemanları (Orijinal Yapın)
const calendar = document.querySelector(".calendar");
const monthYear = document.getElementById("monthYear");
const prevBtn = document.getElementById("prevMonth");
const nextBtn = document.getElementById("nextMonth");
let currentDate = new Date();
const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
let activeAssignmentsGlobal = [];

// =========================
// AUTH & INITIAL LOAD
// =========================
document.addEventListener("DOMContentLoaded", async function () {
    if (!globalToken && !DEV_MODE) {
        alert("Oturum bulunamadı, lütfen giriş yapın.");
        window.location.href = "login.html";
        return;
    }

    if (!DEV_MODE) {
        await fetchHomePageData();
    }

    setupEventListeners();
    renderCalendar(); // İlk açılışta takvimi oluştur
});

function setupEventListeners() {
    document.getElementById("openCreateClass")?.addEventListener("click", () => openModal("createClassModal"));
    document.getElementById("openCreateAssignment")?.addEventListener("click", () => {
        resetForm("createAssignmentModal");
        openModal("createAssignmentModal");
    });

    document.getElementById("classSearch")?.addEventListener("input", function(e) {
        const term = e.target.value.toLowerCase();
        const cards = document.querySelectorAll(".class-card");
        cards.forEach(card => {
            const name = card.querySelector("strong")?.textContent.toLowerCase() || "";
            card.style.display = name.includes(term) ? "flex" : "none";
        });
    });

    document.getElementById("cancelModal")?.addEventListener("click", () => closeModal("createClassModal"));
    document.getElementById("cancelCreateClass")?.addEventListener("click", () => closeModal("createClassModal"));
    document.getElementById("cancelAssignmentModal")?.addEventListener("click", () => closeModal("createAssignmentModal"));
    
    document.querySelectorAll(".modal-overlay .cancel-btn").forEach(btn => {
        btn.addEventListener("click", function() {
             this.closest(".modal-overlay").style.display = "none";
        });
    });

    window.addEventListener("click", (e) => {
        if (e.target.classList.contains("modal-overlay")) {
            e.target.style.display = "none";
        }
    });

    prevBtn?.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    nextBtn?.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });

    document.getElementById("saveClassBtn")?.addEventListener("click", createNewClass);
    document.getElementById("saveAssignmentBtn")?.addEventListener("click", createNewAssignment);
    document.getElementById("updateAssignmentBtn")?.addEventListener("click", sendUpdateAssignment);
}

// =========================
// API FUNCTIONS (GET, POST, PUT, DELETE)
// =========================

async function fetchHomePageData() {
    try {
        const dashResponse = await fetch(`${API_BASE_URL}/dashboard`, {
            headers: getAuthHeaders()
        });

        if (dashResponse.ok) {
            const dashData = await dashResponse.json();
            renderDashboard(dashData);
        } else if (dashResponse.status === 401 || dashResponse.status === 403) {
            handleUnauthorized();
            return;
        }

        const classesResponse = await fetch(`${API_BASE_URL}/classes`, {
            headers: getAuthHeaders()
        });

        if (classesResponse.ok) {
            const classesData = await classesResponse.json();
            renderClasses(classesData);
        } else if (classesResponse.status === 401 || classesResponse.status === 403) {
            handleUnauthorized();
            return;
        }

    } catch (error) {
        console.error("Veri çekme hatası:", error);
    }
}



async function createNewClass() {
    const payload = {
        className: document.getElementById("classNameInput")?.value || document.getElementById("className")?.value,
        enrollmentCode: document.getElementById("enrollmentCodeInput")?.value || document.getElementById("classCode")?.value,
        cefrLevel: document.getElementById("cefrLevelInput")?.value || document.getElementById("classLevel")?.value
    };

    if (!payload.className || !payload.enrollmentCode) {
        alert("Please fill in all required fields.");
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/classes`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            alert("Class successfully created!");
            closeModal("createClassModal");
            fetchHomePageData(); 
        } else {
            const errorText = await response.text();
            alert(`Failed: ${errorText}`);
        }
    } catch (error) {
        console.error("Sınıf oluşturma hatası:", error);
    }
}

//Create Assignment
async function createNewAssignment() {

    const deadlineInput = document.getElementById("assignDeadline")?.value;

    if (!deadlineInput) {
        showToast("Please select a deadline", "error");
        return;
    }

    const parsedDate = new Date(deadlineInput);

    if (isNaN(parsedDate)) {
        showToast("Invalid date", "error");
        return;
    }

    const payload = {
        AssignmentTitle: document.getElementById("assignTitle")?.value,
        AssignmentDescription: document.getElementById("assignDesc")?.value,
        Deadline: parsedDate.toISOString(),
        MinWordCount: parseInt(document.getElementById("assignMinWords")?.value) || 0,
        MaxWordCount: parseInt(document.getElementById("assignMaxWords")?.value) || 0,
        GrammarWeight: parseInt(document.getElementById("weightGrammar")?.value) || 0,
        VocabWeight: parseInt(document.getElementById("weightVocab")?.value) || 0,
        OrganizationWeight: parseInt(document.getElementById("weightOrg")?.value) || 0,
        ContentWeight: parseInt(document.getElementById("weightContent")?.value) || 0
    };

    try {
        const response = await fetch(`${API_BASE_URL}/assignments`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            showToast("Assignment successfully created!");
            closeModal("createAssignmentModal");
            fetchHomePageData();
        } else {
            const errorText = await response.text();
            showToast(errorText || "Failed to create assignment", "error");
        }

    } catch (error) {
        console.error("Ödev hatası:", error);
        showToast("Something went wrong", "error");
    }
}

async function sendUpdateAssignment() {
    const assignmentId = document.getElementById("updateAssignId")?.value;
    if (!assignmentId) return;

    const payload = {
        title: document.getElementById("updateAssignTitle")?.value,
        description: document.getElementById("updateAssignDesc")?.value,
        deadline: document.getElementById("updateAssignDeadline")?.value,
        minWordCount: parseInt(document.getElementById("updateAssignMinWords")?.value) || 0,
        maxWordCount: parseInt(document.getElementById("updateAssignMaxWords")?.value) || 0,
        grammarWeight: parseInt(document.getElementById("updateWeightGrammar")?.value) || 0,
        vocabWeight: parseInt(document.getElementById("updateWeightVocab")?.value) || 0,
        organizationWeight: parseInt(document.getElementById("updateWeightOrg")?.value) || 0,
        contentWeight: parseInt(document.getElementById("updateWeightContent")?.value) || 0
    };

    try {
        const response = await fetch(`${API_BASE_URL}/assignments/${assignmentId}`, {
            method: "PUT",
            headers: getAuthHeaders(true),
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            alert("Assignment successfully updated!");
            closeModal("updateAssignmentModal");
            fetchHomePageData();
        }
    } catch (error) {
        console.error("Güncelleme hatası:", error);
    }
}

async function deleteAssignment(assignmentId) {
    if (!confirm('Are you sure you want to close/delete this assignment?')) return;
    try {
        const response = await fetch(`${API_BASE_URL}/assignments/${assignmentId}`, {
            method: "DELETE",
            headers: getAuthHeaders()
        });
        if (response.ok) {
            alert("Assignment closed successfully.");
            fetchHomePageData();
        }
    } catch (error) {
        console.error("Silme hatası:", error);
    }
}

// =========================
// RENDER FUNCTIONS (HTML'e Basma)
// =========================

function renderDashboard(data) {
    const activeContainer = document.getElementById("activeAssignmentsContainer");
    const completedContainer = document.getElementById("completedAssignmentsContainer");

    if (!activeContainer || !completedContainer) return;

    activeContainer.innerHTML = "";
    completedContainer.innerHTML = "";
    activeAssignmentsGlobal = data.activeAssignments || [];

    data.activeAssignments?.forEach(a => {
        const deadlineDate = new Date(a.assignmentDeadline);
        const formattedDeadline = deadlineDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

        activeContainer.innerHTML += `
            <div class="assignment">
                <div>
                    <strong>${a.assignmentTitle}</strong>
                    <p>Due: ${formattedDeadline}</p>
                </div>
                <div style="display: flex; gap: 10px;">
                    <button class="draft-btn" style="padding: 5px 10px; font-size: 13px;" 
                            onclick="openUpdateModalWithData('${a.assignmentId}', '${a.assignmentTitle.replace(/'/g, "\\'")}', '${a.assignmentDescription?.replace(/'/g, "\\'") || ''}', '${a.assignmentDeadline}', ${a.minWordCount}, ${a.maxWordCount}, ${a.grammarWeight}, ${a.vocabWeight}, ${a.organizationWeight}, ${a.contentWeight})">
                        ✏️ Update
                    </button>
                    <button class="draft-btn" style="padding: 5px 10px; font-size: 13px; color: #dc3545; border-color: #dc3545;" 
                            onclick="deleteAssignment('${a.assignmentId}')">
                        🛑 Close
                    </button>
                </div>
            </div>`;
    });

    data.completedAssignments?.forEach(a => {
        completedContainer.innerHTML += `
            <div class="completed">
                <div>✅ ${a.assignmentTitle} – Completed</div>
                <button class="grading-btn" onclick="window.location.href='blind-grading.html?assignmentId=${a.assignmentId}'">Start Grading</button>
            </div>`;
    });

    renderCalendar();
}

function renderClasses(data) {
    const container = document.getElementById("classListContainer") || document.getElementById("classList");
    if (!container) return;

    container.innerHTML = ""; 

    if (data && data.length > 0) {
        data.forEach(c => {
            container.innerHTML += `
                <div class="class-card" onclick="window.location.href='classdetail.html?classId=${c.classId}'" style="cursor: pointer;">
                    <div>
                        <strong>${c.className}</strong>
                        <p>${c.cefrLevel ? 'Level: ' + c.cefrLevel : (c.semester || '')}</p> 
                    </div>
                    <span style="font-size: 13px; font-weight: bold; color: #52B6BD;">View ›</span>
                </div>`;
        });
    } else {
        container.innerHTML = "<p style='padding: 15px; color: #666;'>No classes found.</p>";
    }
}

function renderCalendar() {
    if (!calendar) return;
    calendar.innerHTML = ""; 

    const daysHeader = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    daysHeader.forEach(day => {
        const div = document.createElement("div");
        div.classList.add("calendar-day-header");
        div.textContent = day;
        calendar.appendChild(div);
    });

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    if(monthYear) monthYear.textContent = `${monthNames[month]} ${year}`;

    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDayIndex; i++) {
        const emptyDiv = document.createElement("div");
        emptyDiv.classList.add("day", "empty");
        calendar.appendChild(emptyDiv);
    }

    for (let i = 1; i <= daysInMonth; i++) {
        const day = document.createElement("div");
        day.classList.add("day");
        
        const dateNum = document.createElement("span");
        dateNum.textContent = i;
        dateNum.style.fontSize = "11px";
        day.appendChild(dateNum);

        const dayAssignments = activeAssignmentsGlobal.filter(a => {
            if (!a.assignmentDeadline) return false;
            const deadline = new Date(a.assignmentDeadline);
            return deadline.getFullYear() === year &&
                   deadline.getMonth() === month &&
                   deadline.getDate() === i;
        });

        dayAssignments.forEach(a => {
            const badge = document.createElement("div");
            badge.classList.add("calendar-assignment");
            badge.textContent = a.assignmentTitle;
            day.appendChild(badge);
        });

        calendar.appendChild(day);
    }
}

// =========================
// MODAL & FORM UTILS
// =========================

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = "flex";
        if (modalId.includes("Assignment")) initWeightCalculation(modal);
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = "none";
}

function resetForm(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.querySelectorAll("input, textarea").forEach(input => input.value = "");
    initWeightCalculation(modal); 
}

function openUpdateModalWithData(id, title, desc, deadline, minWords, maxWords, grammar, vocab, org, content) {
    document.getElementById("updateAssignId").value = id;
    document.getElementById("updateAssignTitle").value = title;
    document.getElementById("updateAssignDesc").value = desc;
    document.getElementById("updateAssignDeadline").value = deadline;
    document.getElementById("updateAssignMinWords").value = minWords;
    document.getElementById("updateAssignMaxWords").value = maxWords;
    document.getElementById("updateWeightGrammar").value = grammar;
    document.getElementById("updateWeightVocab").value = vocab;
    document.getElementById("updateWeightOrg").value = org;
    document.getElementById("updateWeightContent").value = content;
    openModal("updateAssignmentModal");
}

function initWeightCalculation(modal) {
    if (!modal) return;
    const weightInputs = modal.querySelectorAll(".weight-input");
    const isUpdate = modal.id === "updateAssignmentModal";
    const totalDisplay = modal.querySelector(isUpdate ? "#updateWeightTotalDisplay" : "#weightTotalDisplay");
    const errorMessage = modal.querySelector(isUpdate ? "#updateWeightErrorMessage" : "#weightErrorMessage");
    const saveBtn = modal.querySelector(isUpdate ? "#updateAssignmentBtn" : "#saveAssignmentBtn");

    function calculate() {
        let total = 0;
        weightInputs.forEach(input => total += (parseInt(input.value) || 0));
        if (totalDisplay) totalDisplay.textContent = `Total: ${total}%`;
        const isValid = total === 100;
        if (totalDisplay) totalDisplay.style.color = isValid ? "#1A1F51" : "red";
        if (errorMessage) errorMessage.style.display = isValid ? "none" : "block";
        if (saveBtn) {
            saveBtn.disabled = !isValid;
            saveBtn.style.opacity = isValid ? "1" : "0.5";
            saveBtn.style.cursor = isValid ? "pointer" : "not-allowed";
        }
    }
    weightInputs.forEach(input => {
        input.removeEventListener("input", calculate);
        input.addEventListener("input", calculate);
    });
    calculate();
}

function handleUnauthorized() {
    alert("Oturum süreniz doldu.");
    localStorage.removeItem("token");
    window.location.href = "login.html";
}

// CSS Stillendirme (Senin orijinal takvim stilin)
const style = document.createElement('style');
style.innerHTML = `
.calendar-header { display: flex; justify-content: center; align-items: center; gap: 20px; width: 100%; }
#monthYear { margin: 0; text-align: center; min-width: 150px; }
.calendar { display: grid; grid-template-columns: repeat(7, 1fr); border-top: 1px solid #eee; border-left: 1px solid #eee; }
.calendar-day-header, .day { aspect-ratio: 1 / 1; display: flex; flex-direction: column; align-items: center; border-right: 1px solid #eee; border-bottom: 1px solid #eee; padding: 5px; box-sizing: border-box; overflow: hidden; }
.calendar-day-header { background-color: #f9f9f9; font-weight: bold; height: auto; aspect-ratio: auto; padding: 10px 0; }
.calendar-assignment { font-size: 8px; color: #fff; background-color: #52B6BD; padding: 1px 2px; margin-top: 1px; border-radius: 2px; width: 95%; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`;
document.head.appendChild(style);

function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.textContent = message;

    toast.style.position = "fixed";
    toast.style.top = "20px";
    toast.style.right = "20px";
    toast.style.padding = "12px 18px";
    toast.style.borderRadius = "8px";
    toast.style.color = "#fff";
    toast.style.fontSize = "14px";
    toast.style.zIndex = "9999";
    toast.style.boxShadow = "0 4px 10px rgba(0,0,0,0.2)";
    toast.style.transition = "0.3s ease";

    toast.style.background =
        type === "success" ? "#28a745" :
        type === "error" ? "#dc3545" :
        "#333";

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}