// =========================
// GLOBALS & SETTINGS
// =========================
const API_BASE_URL = "https://localhost:7007/api/teacher";
const isLocalhost = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);
const DEV_MODE = isLocalhost && window.location.protocol === "file:";
let globalToken = localStorage.getItem("token");

// =========================
// HELPERS
// =========================
function notify(message, type = "info") {
    if (typeof showToast === "function") {
        showToast(message, type);
    } else {
        alert(message);
    }
}

function logout() {
    localStorage.removeItem("token");
    sessionStorage.clear();
    window.location.replace("log.html");
}

function getAuthHeaders(json = false) {
    const token = localStorage.getItem("token");

    if (!token && !DEV_MODE) {
        logout();
        return {};
    }

    const headers = {
        "Authorization": "Bearer " + token
    };

    if (json) {
        headers["Content-Type"] = "application/json";
    }

    return headers;
}

function handleUnauthorized() {
    notify("Session expired. Please login again.", "warning");

    localStorage.removeItem("token");

    setTimeout(() => {
        window.location.href = "log.html";
    }, 1200);
}

async function getErrorMessage(response, fallback = "Unexpected server error.") {
    try {
        const data = await response.json();
        return data.message || data.error || JSON.stringify(data);
    } catch {
        const text = await response.text();
        return text || fallback;
    }
}

// =========================
// CALENDAR
// =========================
const calendar = document.querySelector(".calendar");
const monthYear = document.getElementById("monthYear");
const prevBtn = document.getElementById("prevMonth");
const nextBtn = document.getElementById("nextMonth");

let currentDate = new Date();

const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

let activeAssignmentsGlobal = [];

// =========================
// AUTH & INITIAL LOAD
// =========================
window.addEventListener("load", async () => {

    console.log("PAGE LOADED");

    if (!globalToken && !DEV_MODE) {

        notify("Session not found. Please login.", "warning");

        setTimeout(() => {
            window.location.href = "log.html";
        }, 1000);

        return;
    }

    setupEventListeners();

    if (!DEV_MODE) {
        await Promise.all([
            fetchHomePageData(),
            loadProfileInformation()
        ]);
    }

    renderCalendar();
});

// =========================
// EVENT LISTENERS
// =========================
function setupEventListeners() {

    document.getElementById("openCreateClass")
        ?.addEventListener("click", () => {
            openModal("createClassModal");
        });

    document.getElementById("openCreateAssignment")
        ?.addEventListener("click", () => {
            resetForm("createAssignmentModal");
            openModal("createAssignmentModal");
        });

    document.getElementById("classSearch")
        ?.addEventListener("input", function (e) {

            const term = e.target.value.toLowerCase();
            const cards = document.querySelectorAll(".class-card");

            cards.forEach(card => {

                const name =
                    card.querySelector("strong")
                        ?.textContent
                        .toLowerCase() || "";

                card.style.display =
                    name.includes(term) ? "flex" : "none";
            });
        });

    document.getElementById("cancelModal")
        ?.addEventListener("click", () => closeModal("createClassModal"));

    document.getElementById("cancelCreateClass")
        ?.addEventListener("click", () => closeModal("createClassModal"));

    document.getElementById("cancelAssignmentModal")
        ?.addEventListener("click", () => closeModal("createAssignmentModal"));

    document.querySelectorAll(".modal-overlay .cancel-btn")
        .forEach(btn => {

            btn.addEventListener("click", function () {
                this.closest(".modal-overlay").style.display = "none";
            });

        });

    document.getElementById("closeProfilePanel")
        ?.addEventListener("click", () => {
            closeModal("profilePanelModal");
        });

    document.getElementById("updatePasswordBtn")
        ?.addEventListener("click", changePassword);

    document.getElementById("logoutBtn")
        ?.addEventListener("click", logout);

    document.querySelector(".profile-circle")
        ?.addEventListener("click", async () => {

            openModal("profilePanelModal");

            await loadProfileInformation();

        });

    const profileModal = document.getElementById("profilePanelModal");
    const profilePanel = document.querySelector(".profile-panel");

    profileModal?.addEventListener("click", (e) => {

        if (!profilePanel.contains(e.target)) {
            closeModal("profilePanelModal");
        }

    });

    window.addEventListener("click", (e) => {

        if (e.target.classList.contains("modal-overlay")) {
            e.target.style.display = "none";
        }

    });

    prevBtn?.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextBtn?.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    document.getElementById("saveClassBtn")
        ?.addEventListener("click", createNewClass);

    document.getElementById("saveAssignmentBtn")
        ?.addEventListener("click", createNewAssignment);

    document.getElementById("updateAssignmentBtn")
        ?.addEventListener("click", sendUpdateAssignment);
}

// =========================
// API FUNCTIONS
// =========================
async function fetchHomePageData() {

    try {

        const [dashResponse, classesResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/dashboard`, {
                headers: getAuthHeaders()
            }),

            fetch(`${API_BASE_URL}/classes`, {
                headers: getAuthHeaders()
            })
        ]);

        if (
            dashResponse.status === 401 ||
            dashResponse.status === 403 ||
            classesResponse.status === 401 ||
            classesResponse.status === 403
        ) {
            handleUnauthorized();
            return;
        }

        if (!dashResponse.ok || !classesResponse.ok) {

            const dashError =
                !dashResponse.ok
                    ? await getErrorMessage(dashResponse)
                    : "";

            const classError =
                !classesResponse.ok
                    ? await getErrorMessage(classesResponse)
                    : "";

            notify(
                dashError || classError || "Failed to load homepage data.",
                "error"
            );

            return;
        }

        const dashData = await dashResponse.json();
        const classesData = await classesResponse.json();

        renderDashboard(dashData);
        renderClasses(classesData);

    } catch (error) {

        console.error("HOME DATA ERROR:", error);

        notify(
            "Could not connect to server. Please check backend connection.",
            "error"
        );

        document.getElementById("activeAssignmentsContainer").innerHTML =
            "<p style='color:red'>Failed to load data</p>";

        document.getElementById("classListContainer").innerHTML =
            "<p style='color:red'>Failed to load classes</p>";

    } finally {

        const loadingEls =
            document.querySelectorAll(".loading, .spinner, .loader");

        loadingEls.forEach(el => el.remove());
    }
}

// =========================
// CREATE CLASS
// =========================
async function createNewClass() {

    const payload = {
        className:
            document.getElementById("classNameInput")?.value.trim()
            || document.getElementById("className")?.value.trim(),

        enrollmentCode:
            document.getElementById("enrollmentCodeInput")?.value.trim()
            || document.getElementById("classCode")?.value.trim(),

        cefrLevel:
            document.getElementById("cefrLevelInput")?.value
            || document.getElementById("classLevel")?.value
    };

    if (!payload.className || !payload.enrollmentCode) {

        notify("Please fill in all required fields.", "warning");
        return;
    }

    try {

        const response = await fetch(`${API_BASE_URL}/classes`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify(payload)
        });

        if (response.status === 401 || response.status === 403) {
            handleUnauthorized();
            return;
        }

        if (response.ok) {

            notify("Class successfully created.", "success");

            closeModal("createClassModal");

            fetchHomePageData();

            return;
        }

        const errorText = await getErrorMessage(
            response,
            "Class could not be created."
        );

        notify(errorText, "error");

    } catch (error) {

        console.error("Class create error:", error);

        notify(
            "Could not create class. Please check backend connection.",
            "error"
        );
    }
}

// =========================
// CREATE ASSIGNMENT
// =========================
async function createNewAssignment() {

    const deadlineInput =
        document.getElementById("assignDeadline")?.value;

    if (!deadlineInput) {

        notify("Please select a deadline.", "warning");
        return;
    }

    const parsedDate = new Date(deadlineInput);

    if (isNaN(parsedDate)) {

        notify("Invalid deadline date.", "warning");
        return;
    }

    const payload = {
        AssignmentTitle:
            document.getElementById("assignTitle")?.value.trim(),

        AssignmentDescription:
            document.getElementById("assignDesc")?.value.trim(),

        Deadline: parsedDate.toISOString(),

        MinWordCount:
            parseInt(document.getElementById("assignMinWords")?.value) || 0,

        MaxWordCount:
            parseInt(document.getElementById("assignMaxWords")?.value) || 0,

        GrammarWeight:
            parseInt(document.getElementById("weightGrammar")?.value) || 0,

        VocabWeight:
            parseInt(document.getElementById("weightVocab")?.value) || 0,

        OrganizationWeight:
            parseInt(document.getElementById("weightOrg")?.value) || 0,

        ContentWeight:
            parseInt(document.getElementById("weightContent")?.value) || 0
    };

    if (!payload.AssignmentTitle) {
        notify("Assignment title is required.", "warning");
        return;
    }

    if (!payload.AssignmentDescription) {
        notify("Assignment description is required.", "warning");
        return;
    }

    if (payload.MinWordCount > payload.MaxWordCount) {
        notify(
            "Minimum word count cannot be greater than maximum word count.",
            "warning"
        );
        return;
    }

    try {

        const response = await fetch(`${API_BASE_URL}/assignments`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify(payload)
        });

        if (response.status === 401 || response.status === 403) {
            handleUnauthorized();
            return;
        }

        if (response.ok) {

            notify("Assignment successfully created.", "success");

            closeModal("createAssignmentModal");

            fetchHomePageData();

            return;
        }

        const errorText = await getErrorMessage(
            response,
            "Failed to create assignment."
        );

        notify(errorText, "error");

    } catch (error) {

        console.error("Assignment create error:", error);

        notify(
            "Could not create assignment. Please check backend connection.",
            "error"
        );
    }
}

// =========================
// UPDATE ASSIGNMENT
// =========================
async function sendUpdateAssignment() {

    const assignmentId =
        document.getElementById("updateAssignId")?.value;

    if (!assignmentId) {

        notify("Assignment id not found.", "error");
        return;
    }

    const payload = {
        title:
            document.getElementById("updateAssignTitle")?.value.trim(),

        description:
            document.getElementById("updateAssignDesc")?.value.trim(),

        deadline:
            document.getElementById("updateAssignDeadline")?.value,

        minWordCount:
            parseInt(document.getElementById("updateAssignMinWords")?.value) || 0,

        maxWordCount:
            parseInt(document.getElementById("updateAssignMaxWords")?.value) || 0,

        grammarWeight:
            parseInt(document.getElementById("updateWeightGrammar")?.value) || 0,

        vocabWeight:
            parseInt(document.getElementById("updateWeightVocab")?.value) || 0,

        organizationWeight:
            parseInt(document.getElementById("updateWeightOrg")?.value) || 0,

        contentWeight:
            parseInt(document.getElementById("updateWeightContent")?.value) || 0
    };

    if (!payload.title) {
        notify("Assignment title is required.", "warning");
        return;
    }

    if (!payload.description) {
        notify("Assignment description is required.", "warning");
        return;
    }

    if (!payload.deadline) {
        notify("Deadline is required.", "warning");
        return;
    }

    if (payload.minWordCount > payload.maxWordCount) {
        notify(
            "Minimum word count cannot be greater than maximum word count.",
            "warning"
        );
        return;
    }

    try {

        const response = await fetch(
            `${API_BASE_URL}/assignments/${assignmentId}`,
            {
                method: "PUT",
                headers: getAuthHeaders(true),
                body: JSON.stringify(payload)
            }
        );

        if (response.status === 401 || response.status === 403) {
            handleUnauthorized();
            return;
        }

        if (response.ok) {

            notify("Assignment successfully updated.", "success");

            closeModal("updateAssignmentModal");

            fetchHomePageData();

            return;
        }

        const errorText = await getErrorMessage(
            response,
            "Assignment could not be updated."
        );

        notify(errorText, "error");

    } catch (error) {

        console.error("Update error:", error);

        notify(
            "Could not update assignment. Please check backend connection.",
            "error"
        );
    }
}

// =========================
// DELETE ASSIGNMENT
// =========================
async function deleteAssignment(assignmentId) {

    const isConfirmed =
        confirm("Are you sure you want to close/delete this assignment?");

    if (!isConfirmed) return;

    try {

        const response = await fetch(
            `${API_BASE_URL}/assignments/${assignmentId}`,
            {
                method: "DELETE",
                headers: getAuthHeaders()
            }
        );

        if (response.status === 401 || response.status === 403) {
            handleUnauthorized();
            return;
        }

        if (response.ok) {

            notify("Assignment closed successfully.", "success");

            fetchHomePageData();

            return;
        }

        const errorText = await getErrorMessage(
            response,
            "Assignment could not be closed."
        );

        notify(errorText, "error");

    } catch (error) {

        console.error("Delete error:", error);

        notify(
            "Could not close assignment. Please check backend connection.",
            "error"
        );
    }
}

// =========================
// PROFILE
// =========================
async function loadProfileInformation() {

    try {

        const response = await fetch(
            "https://localhost:7007/api/UserAuth/me",
            {
                headers: getAuthHeaders()
            }
        );

        if (
            response.status === 401 ||
            response.status === 403
        ) {
            handleUnauthorized();
            return;
        }

        if (!response.ok) {
            throw new Error("Profile fetch failed");
        }

        const data = await response.json();

        document.getElementById("profileFullName").textContent =
            data.fullName || "Unknown User";

        document.getElementById("profileEmail").textContent =
            data.email || "No Email";

        document.getElementById("profileInstitution").textContent =
            data.institutionName || "Institution";

        document.getElementById("sidebarFullName").textContent =
            data.fullName || "Unknown User";

    } catch (err) {

        console.error(err);

        document.getElementById("profileFullName").textContent =
            "Profile could not load";
    }
}

// =========================
// CHANGE PASSWORD
// =========================
async function changePassword() {

    const currentPassword =
        document.getElementById("currentPassword").value;

    const newPassword =
        document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    if (!currentPassword || !newPassword || !confirmPassword) {

        notify("Please fill all fields", "error");
        return;
    }

    if (newPassword !== confirmPassword) {

        notify("Passwords do not match", "error");
        return;
    }

    try {

        const response = await fetch(
            "https://localhost:7007/api/UserAuth/change-password",
            {
                method: "POST",
                headers: getAuthHeaders(true),
                body: JSON.stringify({
                    currentPassword: currentPassword,
                    newPassword: newPassword
                })
            }
        );

        if (
            response.status === 401 ||
            response.status === 403
        ) {
            handleUnauthorized();
            return;
        }

        if (response.ok) {

            notify("Password updated successfully", "success");

            document.getElementById("currentPassword").value = "";
            document.getElementById("newPassword").value = "";
            document.getElementById("confirmPassword").value = "";

        } else {

            const errorText = await getErrorMessage(
                response,
                "Password update failed"
            );

            notify(errorText, "error");
        }

    } catch (err) {

        console.error(err);

        notify("Something went wrong", "error");
    }
}

// =========================
// RENDER FUNCTIONS
// =========================
function renderDashboard(data) {

    const activeContainer =
        document.getElementById("activeAssignmentsContainer");

    const completedContainer =
        document.getElementById("completedAssignmentsContainer");

    if (!activeContainer || !completedContainer) return;

    activeContainer.innerHTML = "";
    completedContainer.innerHTML = "";

    activeAssignmentsGlobal =
        data.activeAssignments || [];

    if (
        !data.activeAssignments ||
        data.activeAssignments.length === 0
    ) {

        activeContainer.innerHTML =
            "<p style='padding: 15px; color: #666;'>No active assignments found.</p>";
    }

    data.activeAssignments?.forEach(a => {

        const deadlineDate = new Date(a.assignmentDeadline);

        const formattedDeadline =
            deadlineDate.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short"
            });

        activeContainer.innerHTML += `
            <div class="assignment">
                <div>
                    <strong>${a.assignmentTitle}</strong>
                    <p>Due: ${formattedDeadline}</p>
                </div>

                <div style="display: flex; gap: 10px;">

                    <button 
                        class="draft-btn"
                        style="padding: 5px 10px; font-size: 13px;"
                        onclick="openUpdateModalWithData(
                            '${a.assignmentId}',
                            '${String(a.assignmentTitle).replace(/'/g, "\\'")}',
                            '${String(a.assignmentDescription || "").replace(/'/g, "\\'")}',
                            '${a.assignmentDeadline}',
                            ${a.minWordCount},
                            ${a.maxWordCount},
                            ${a.grammarWeight},
                            ${a.vocabWeight},
                            ${a.organizationWeight},
                            ${a.contentWeight}
                        )">

                        ✏️ Update

                    </button>

                    <button
                        class="draft-btn"
                        style="padding: 5px 10px; font-size: 13px; color: #dc3545; border-color: #dc3545;"
                        onclick="deleteAssignment('${a.assignmentId}')">

                        🛑 Close

                    </button>

                </div>
            </div>
        `;
    });

    if (
        !data.completedAssignments ||
        data.completedAssignments.length === 0
    ) {

        completedContainer.innerHTML =
            "<p style='padding: 15px; color: #666;'>No completed assignments found.</p>";
    }

    data.completedAssignments?.forEach(a => {

        completedContainer.innerHTML += `
            <div class="completed">

                <div>
                    ✅ ${a.assignmentTitle} – Completed
                </div>

                <button
                    class="grading-btn"
                    onclick="window.location.href='blind-grading.html?assignmentId=${a.assignmentId}'">

                    Start Grading

                </button>

            </div>
        `;
    });

    renderCalendar();
}

function renderClasses(data) {

    const container =
        document.getElementById("classListContainer")
        || document.getElementById("classList");

    if (!container) return;

    container.innerHTML = "";

    if (data && data.length > 0) {

        data.forEach(c => {

            container.innerHTML += `
                <div 
                    class="class-card"
                    onclick="window.location.href='classdetail.html?classId=${c.classId}'"
                    style="cursor: pointer;">

                    <div>
                        <strong>${c.className}</strong>

                        <p>
                            ${
                                c.cefrLevel
                                    ? "Level: " + c.cefrLevel
                                    : (c.semester || "")
                            }
                        </p>
                    </div>

                    <span
                        style="font-size: 13px; font-weight: bold; color: #52B6BD;">

                        View ›

                    </span>
                </div>
            `;
        });

    } else {

        container.innerHTML =
            "<p style='padding: 15px; color: #666;'>No classes found.</p>";
    }
}

// =========================
// CALENDAR RENDER
// =========================
function renderCalendar() {

    if (!calendar) return;

    calendar.innerHTML = "";

    const daysHeader =
        ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    daysHeader.forEach(day => {

        const div = document.createElement("div");

        div.classList.add("calendar-day-header");

        div.textContent = day;

        calendar.appendChild(div);
    });

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    if (monthYear) {
        monthYear.textContent = `${monthNames[month]} ${year}`;
    }

    const firstDayIndex =
        new Date(year, month, 1).getDay();

    const daysInMonth =
        new Date(year, month + 1, 0).getDate();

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

        const dayAssignments =
            activeAssignmentsGlobal.filter(a => {

                if (!a.assignmentDeadline) return false;

                const deadline =
                    new Date(a.assignmentDeadline);

                return (
                    deadline.getFullYear() === year &&
                    deadline.getMonth() === month &&
                    deadline.getDate() === i
                );
            });

        dayAssignments.forEach(a => {

            const badge =
                document.createElement("div");

            badge.classList.add("calendar-assignment");

            badge.textContent =
                a.assignmentTitle;

            day.appendChild(badge);
        });

        calendar.appendChild(day);
    }
}

// =========================
// MODAL & FORM UTILS
// =========================
function openModal(modalId) {

    const modal =
        document.getElementById(modalId);

    if (modal) {

        modal.style.display = "flex";

        if (modalId.includes("Assignment")) {
            initWeightCalculation(modal);
        }
    }
}

function closeModal(modalId) {

    const modal =
        document.getElementById(modalId);

    if (modal) {
        modal.style.display = "none";
    }
}

function resetForm(modalId) {

    const modal =
        document.getElementById(modalId);

    if (!modal) return;

    modal.querySelectorAll("input, textarea")
        .forEach(input => {
            input.value = "";
        });

    initWeightCalculation(modal);
}

function openUpdateModalWithData(
    id,
    title,
    desc,
    deadline,
    minWords,
    maxWords,
    grammar,
    vocab,
    org,
    content
) {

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

    const weightInputs =
        modal.querySelectorAll(".weight-input");

    const isUpdate =
        modal.id === "updateAssignmentModal";

    const totalDisplay =
        modal.querySelector(
            isUpdate
                ? "#updateWeightTotalDisplay"
                : "#weightTotalDisplay"
        );

    const errorMessage =
        modal.querySelector(
            isUpdate
                ? "#updateWeightErrorMessage"
                : "#weightErrorMessage"
        );

    const saveBtn =
        modal.querySelector(
            isUpdate
                ? "#updateAssignmentBtn"
                : "#saveAssignmentBtn"
        );

    function calculate() {

        let total = 0;

        weightInputs.forEach(input => {
            total += parseInt(input.value) || 0;
        });

        const isValid = total === 100;

        if (totalDisplay) {

            totalDisplay.textContent =
                `Total: ${total}%`;

            totalDisplay.style.color =
                isValid ? "#1A1F51" : "red";
        }

        if (errorMessage) {
            errorMessage.style.display =
                isValid ? "none" : "block";
        }

        if (saveBtn) {

            saveBtn.disabled = !isValid;

            saveBtn.style.opacity =
                isValid ? "1" : "0.5";

            saveBtn.style.cursor =
                isValid ? "pointer" : "not-allowed";
        }
    }

    weightInputs.forEach(input => {

        input.removeEventListener("input", calculate);

        input.addEventListener("input", calculate);
    });

    calculate();
}

// =========================
// TOAST
// =========================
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
        type === "success"
            ? "#28a745"
            : type === "error"
                ? "#dc3545"
                : type === "warning"
                    ? "#ff9800"
                    : "#333";

    document.body.appendChild(toast);

    setTimeout(() => {

        toast.style.opacity = "0";

        setTimeout(() => {
            toast.remove();
        }, 300);

    }, 2500);
}

// =========================
// CSS STYLE INJECTION
// =========================
const style = document.createElement("style");

style.innerHTML = `
.calendar-header {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 20px;
    width: 100%;
}

#monthYear {
    margin: 0;
    text-align: center;
    min-width: 150px;
}

.calendar {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    border-top: 1px solid #eee;
    border-left: 1px solid #eee;
}

.calendar-day-header,
.day {
    aspect-ratio: 1 / 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    border-right: 1px solid #eee;
    border-bottom: 1px solid #eee;
    padding: 5px;
    box-sizing: border-box;
    overflow: hidden;
}

.calendar-day-header {
    background-color: #f9f9f9;
    font-weight: bold;
    height: auto;
    aspect-ratio: auto;
    padding: 10px 0;
}

.calendar-assignment {
    font-size: 8px;
    color: #fff;
    background-color: #52B6BD;
    padding: 1px 2px;
    margin-top: 1px;
    border-radius: 2px;
    width: 95%;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
`;

document.head.appendChild(style);