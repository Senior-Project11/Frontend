const API_BASE_URL = "https://localhost:7007/api/teacher";
const isLocalhost = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);
const DEV_MODE = isLocalhost && window.location.protocol === "file:"; 
let globalToken = localStorage.getItem("token");

function getAuthHeaders(json = false) {
    const token = localStorage.getItem("token");
    const headers = { "Authorization": "Bearer " + token };
    if (json) { headers["Content-Type"] = "application/json"; }
    return headers;
}

const calendar = document.querySelector(".calendar");
const monthYear = document.getElementById("monthYear");
const prevBtn = document.getElementById("prevMonth");
const nextBtn = document.getElementById("nextMonth");
let currentDate = new Date();
const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
let activeAssignmentsGlobal = [];

document.addEventListener("DOMContentLoaded", async function () {
    if (!globalToken && !DEV_MODE) {
        window.location.href = "login.html";
        return;
    }
    if (!DEV_MODE) {
        await fetchHomePageData();
    }
    setupEventListeners();
    renderCalendar();
    fillProfile();
});

function setupEventListeners() {
    document.getElementById("openCreateClass")?.addEventListener("click", () => openModal("createClassModal"));
    document.getElementById("confirmChangePassword")?.addEventListener("click", changePassword);
    
    prevBtn?.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    nextBtn?.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });

    document.getElementById("saveClassBtn")?.addEventListener("click", createNewClass);
    document.getElementById("updateAssignmentBtn")?.addEventListener("click", sendUpdateAssignment);
}

function fillProfile() {
    const circle = document.getElementById("userProfileCircle");
    if (circle) { circle.textContent = "TR"; }
}

async function fetchHomePageData() {
    try {
        const dashResponse = await fetch(`${API_BASE_URL}/dashboard`, { headers: getAuthHeaders() });
        if (dashResponse.ok) {
            const dashData = await dashResponse.json();
            renderDashboard(dashData);
        }
        const classesResponse = await fetch(`${API_BASE_URL}/classes`, { headers: getAuthHeaders() });
        if (classesResponse.ok) {
            const classesData = await classesResponse.json();
            renderClasses(classesData);
        }
    } catch (error) { console.error(error); }
}

async function changePassword() {
    const newPassword = document.getElementById("newPasswordInput").value;
    try {
        const response = await fetch(`https://localhost:7007/api/auth/change-password`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify({ password: newPassword })
        });
        if (response.ok) {
            showToast("Password updated!");
            closeModal("changePasswordModal");
        }
    } catch (error) { console.error(error); }
}

async function createNewClass() {
    const payload = {
        className: document.getElementById("className").value,
        enrollmentCode: document.getElementById("classCode").value,
        cefrLevel: document.getElementById("classLevel").value
    };
    try {
        const response = await fetch(`${API_BASE_URL}/classes`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify(payload)
        });
        if (response.ok) {
            showToast("Class created successfully!");
            closeModal("createClassModal");
            fetchHomePageData(); 
        }
    } catch (error) { console.error(error); }
}

function renderDashboard(data) {
    const activeContainer = document.getElementById("activeAssignmentsContainer");
    const completedContainer = document.getElementById("completedAssignmentsContainer");
    if (!activeContainer || !completedContainer) return;
    activeContainer.innerHTML = "";
    completedContainer.innerHTML = "";
    activeAssignmentsGlobal = data.activeAssignments || [];

    data.activeAssignments?.forEach(a => {
        activeContainer.innerHTML += `
            <div class="assignment">
                <div onclick="window.location.href='grading.html?assignmentId=${a.assignmentId}'" style="cursor:pointer">
                    <strong>${a.assignmentTitle}</strong>
                    <p>Due: ${new Date(a.assignmentDeadline).toLocaleDateString('en-GB')}</p>
                </div>
                <button class="draft-btn" onclick="openUpdateModalWithData('${a.assignmentId}', '${a.assignmentTitle}', '${a.assignmentDescription}', '${a.assignmentDeadline}', ${a.minWordCount}, ${a.maxWordCount}, ${a.grammarWeight}, ${a.vocabWeight}, ${a.organizationWeight}, ${a.contentWeight}, ${a.mechanicsWeight})">✏️ Update</button>
            </div>`;
    });

    data.completedAssignments?.forEach(a => {
        completedContainer.innerHTML += `
            <div class="completed">
                <div>✅ ${a.assignmentTitle}</div>
                <button class="grading-btn" onclick="window.location.href='grading.html?assignmentId=${a.assignmentId}'">View Results</button>
            </div>`;
    });
    renderCalendar();
}

function renderClasses(data) {
    const container = document.getElementById("classList");
    if (!container) return;
    container.innerHTML = data.map(c => `
        <div class="class-card" onclick="window.location.href='classdetail.html?classId=${c.classId}'">
            <div>
                <strong>${c.className}</strong>
                <p>Not Ortalaması: ${c.averageGrade || '0.0'}</p> 
            </div>
            <span>View ›</span>
        </div>`).join('');
}

function renderCalendar() {
    if (!calendar) return;
    calendar.innerHTML = "<div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>";
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    monthYear.textContent = `${monthNames[month]} ${year}`;
    const firstDay = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) { calendar.innerHTML += `<div class="day empty"></div>`; }
    for (let i = 1; i <= days; i++) {
        const hasTask = activeAssignmentsGlobal.some(a => new Date(a.assignmentDeadline).getDate() === i && new Date(a.assignmentDeadline).getMonth() === month);
        calendar.innerHTML += `<div class="day">${i}${hasTask ? '<div class="calendar-assignment">Task</div>' : ''}</div>`;
    }
}

function openModal(id) { document.getElementById(id).style.display = "flex"; }
function closeModal(id) { document.getElementById(id).style.display = "none"; }

function showToast(message) {
    const t = document.createElement("div");
    t.style = "position:fixed; bottom:20px; left:50%; transform:translateX(-50%); background:#28a745; color:white; padding:12px 25px; border-radius:50px; z-index:9999;";
    t.textContent = `✅ ${message}`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3000);
}