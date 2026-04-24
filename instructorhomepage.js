
const API_BASE_URL = "https://localhost:7007/api/teacher"; 
let globalToken = localStorage.getItem("token");

const calendar = document.querySelector(".calendar");
const monthYear = document.getElementById("monthYear");
const prevBtn = document.getElementById("prevMonth");
const nextBtn = document.getElementById("nextMonth");
let currentDate = new Date();
const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
let activeAssignmentsGlobal = [];


document.addEventListener("DOMContentLoaded", async function () {

    if (!globalToken) {
        window.location.href = "login.html";
        return;
    }

    await fetchHomePageData();
    setupEventListeners();
});

function setupEventListeners() {
    document.getElementById("openCreateClass")?.addEventListener("click", () => openModal("createClassModal"));
    document.getElementById("openCreateAssignment")?.addEventListener("click", () => {
        resetForm("createAssignmentModal");
        openModal("createAssignmentModal");
    });

    document.getElementById("classSearch")?.addEventListener("input", function(e) {
        const term = e.target.value.toLowerCase();
        document.querySelectorAll(".class-card").forEach(card => {
            const name = card.querySelector("strong")?.textContent.toLowerCase() || "";
            card.style.display = name.includes(term) ? "flex" : "none";
        });
    });

    document.getElementById("saveClassBtn")?.addEventListener("click", createNewClass);
    document.getElementById("saveAssignmentBtn")?.addEventListener("click", createNewAssignment);
    document.getElementById("updateAssignmentBtn")?.addEventListener("click", sendUpdateAssignment);

    prevBtn?.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    nextBtn?.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });
}



async function fetchHomePageData() {
    try {
        const dashResp = await fetch(`${API_BASE_URL}/dashboard`, {
            headers: { "Authorization": `Bearer ${globalToken}` }
        });
        if (dashResp.ok) {
            const data = await dashResp.json();
            renderDashboard(data);
        }

        const classesResp = await fetch(`${API_BASE_URL}/classes`, {
            headers: { "Authorization": `Bearer ${globalToken}` }
        });
        if (classesResp.ok) {
            const classesData = await classesResp.json();
            renderClasses(classesData);
        }
    } catch (error) {
        console.error("Fetch hatası:", error);
    }
}

async function createNewClass() {
    const payload = {
        className: document.getElementById("classNameInput")?.value || document.getElementById("className")?.value,
        enrollmentCode: document.getElementById("enrollmentCodeInput")?.value || document.getElementById("classCode")?.value,
        cefrLevel: document.getElementById("cefrLevelInput")?.value || document.getElementById("classLevel")?.value
    };

    try {
        const response = await fetch(`${API_BASE_URL}/classes`, {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${globalToken}`, 
                "Content-Type": "application/json" 
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            closeModal("createClassModal");
            showSuccessToast("Class Created!", `${payload.className} is now active.`); // Estetik onay mesajı
            fetchHomePageData(); 
        }
    } catch (error) { console.error(error); }
}

async function createNewAssignment() {
    const payload = {
        title: document.getElementById("assignTitle").value,
        description: document.getElementById("assignDesc").value,
        deadline: document.getElementById("assignDeadline").value,
        minWordCount: parseInt(document.getElementById("assignMinWords").value),
        maxWordCount: parseInt(document.getElementById("assignMaxWords").value),
        grammarWeight: parseInt(document.getElementById("weightGrammar").value),
        vocabWeight: parseInt(document.getElementById("weightVocab").value),
        organizationWeight: parseInt(document.getElementById("weightOrg").value),
        contentWeight: parseInt(document.getElementById("weightContent").value)
    };

    try {
        const response = await fetch(`${API_BASE_URL}/assignments`, { // Swagger: POST /api/teacher/assignments
            method: "POST",
            headers: { "Authorization": `Bearer ${globalToken}`, "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            showSuccessToast("Assignment Added!", "The task has been sent to students.");
            closeModal("createAssignmentModal");
            fetchHomePageData();
        }
    } catch (error) { console.error(error); }
}

async function deleteAssignment(id) {
    if (!confirm('Close this assignment?')) return;
    try {
        const resp = await fetch(`${API_BASE_URL}/assignments/${id}`, { // Swagger: DELETE /api/teacher/assignments/{id}
            method: "DELETE",
            headers: { "Authorization": `Bearer ${globalToken}` }
        });
        if (resp.ok) fetchHomePageData();
    } catch (error) { console.error(error); }
}



function renderDashboard(data) {
    const activeContainer = document.getElementById("activeAssignmentsContainer");
    const completedContainer = document.getElementById("completedAssignmentsContainer");
    if (!activeContainer || !completedContainer) return;

    activeContainer.innerHTML = "";
    completedContainer.innerHTML = "";
    activeAssignmentsGlobal = data.activeAssignments || [];

    // Aktif Ödevler
    activeAssignmentsGlobal.forEach(a => {
        activeContainer.innerHTML += `
            <div class="assignment">
                <div onclick="goToGrading('${a.assignmentId}')" style="cursor:pointer">
                    <strong>${a.assignmentTitle}</strong>
                    <p>Due: ${new Date(a.assignmentDeadline).toLocaleDateString('en-GB')}</p>
                </div>
                <div style="display: flex; gap: 8px;">
                    <button class="draft-btn" onclick="deleteAssignment('${a.assignmentId}')">🛑 Close</button>
                </div>
            </div>`;
    });

    data.completedAssignments?.forEach(a => {
        completedContainer.innerHTML += `
            <div class="completed">
                <div>✅ ${a.assignmentTitle}</div>
                <button class="grading-btn" onclick="goToGrading('${a.assignmentId}')">Start Grading</button>
            </div>`;
    });

    renderCalendar();
}

function renderClasses(data) {
    const container = document.getElementById("classListContainer") || document.getElementById("classList");
    if (!container) return;
    container.innerHTML = data.map(c => `
        <div class="class-card" onclick="window.location.href='classdetail.html?classId=${c.classId}'">
            <div><strong>${c.className}</strong><p>Level: ${c.cefrLevel || 'N/A'}</p></div>
            <span>View ›</span>
        </div>`).join('');
}

function goToGrading(id) {
    // Swagger: /api/teacher/assignments/{assignmentId}/grading-page
    window.location.href = `grading.html?assignmentId=${id}`;
}

function showSuccessToast(title, message) {
    const toast = document.createElement("div");
    toast.style = "position:fixed; top:20px; right:20px; background:#1A1F51; color:white; padding:20px; border-radius:12px; z-index:9999; box-shadow:0 10px 30px rgba(0,0,0,0.2); animation: slideIn 0.5s ease-out;";
    toast.innerHTML = `<strong>${title}</strong><p style="margin:5px 0 0; font-size:13px;">${message}</p>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
}

function renderCalendar() {
    if (!calendar) return;
    calendar.innerHTML = ""; 

}

function openModal(id) { document.getElementById(id).style.display = "flex"; }
function closeModal(id) { document.getElementById(id).style.display = "none"; }