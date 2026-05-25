const API_BASE_URL = "https://localhost:7007/api/teacher";

// AUTH CHECK
const token = localStorage.getItem("token");

if (!token) {
    window.location.replace("log.html");
}

try {

    const payload =
        JSON.parse(
            atob(token.split(".")[1])
        );

    const role =
        payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
        payload["role"];

    // sadece Teacher ve Admin
    if (
        role !== "ÃÄretmen" &&
        role !== "Admin"
    ) {

        localStorage.removeItem("token");

        window.location.replace("log.html");
    }

} catch {

    localStorage.removeItem("token");

    window.location.replace("log.html");
}

const isLocalhost =
    ["localhost", "127.0.0.1", ""]
        .includes(window.location.hostname);
const DEV_MODE =
    isLocalhost &&
    window.location.protocol === "file:";

let globalToken =
    localStorage.getItem("token");

// =========================
// CALENDAR GLOBALS
// =========================

const calendar =
    document.querySelector(".calendar");

const monthYear =
    document.getElementById("monthYear");

const prevBtn =
    document.getElementById("prevMonth");

const nextBtn =
    document.getElementById("nextMonth");

let currentDate =
    new Date();

const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
];

// =========================
// DASHBOARD / PAGINATION STATE
// =========================

let activeAssignmentsGlobal = [];

let activePage = 1;

let completedPage = 1;

const pageSize = 5;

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
    const token =
        localStorage.getItem("token");

    if (!token && !DEV_MODE) {
        logout();
        return {};
    }

    const headers = {
        "Authorization": "Bearer " + token
    };

    if (json) {
        headers["Content-Type"] =
            "application/json";
    }

    return headers;
}

function handleUnauthorized() {
    notify(
        "Session expired. Please login again.",
        "warning"
    );

    localStorage.removeItem("token");

    setTimeout(() => {
        window.location.href = "log.html";
    }, 1200);
}

async function getErrorMessage(
    response,
    fallback = "Unexpected server error."
) {
    try {
        const data =
            await response.json();

        return (
            data.message ||
            data.error ||
            JSON.stringify(data)
        );
    } catch {
        const text =
            await response.text();

        return text || fallback;
    }
}

function isAssignmentActive(a) {
    const activeValue =
        a.assignmentActiveSt ??
        a.assignmentActive ??
        a.isActive ??
        a.activeSt ??
        true;

    return (
        activeValue === true ||
        activeValue === 1
    );
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function normalizeDateTimeLocal(value) {
    if (!value) return "";

    let raw = String(value).trim();

    if (!raw.endsWith("Z")) {
        raw += "Z";
    }

    const date = new Date(raw);

    if (isNaN(date)) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${year}-${month}-${day}T${hours}:${minutes}`;
}


function getAssignmentMinWords(a) {
    return (
        a.minWords ??
        a.minWordCount ??
        a.MinWords ??
        a.MinWordCount ??
        0
    );
}

function getAssignmentMaxWords(a) {
    return (
        a.maxWords ??
        a.maxWordCount ??
        a.MaxWords ??
        a.MaxWordCount ??
        0
    );
}

function getGrammarWeight(a) {
    return (
        a.grammerWeight ??
        a.grammarWeight ??
        a.GrammerWeight ??
        a.GrammarWeight ??
        0
    );
}

function getVocabularyWeight(a) {
    return (
        a.vocabularyWeight ??
        a.vocabWeight ??
        a.VocabularyWeight ??
        a.VocabWeight ??
        0
    );
}

function getOrganizationWeight(a) {
    return (
        a.organizationWeight ??
        a.OrganizationWeight ??
        0
    );
}

function getContentWeight(a) {
    return (
        a.contentWeight ??
        a.ContentWeight ??
        0
    );
}

function getMechanicsWeight(a) {
    return (
        a.mechanicsWeight ??
        a.MechanicsWeight ??
        0
    );
}

function getAssignmentDeadline(a) {
    return (
        a.assignmentDeadline ??
        a.deadline ??
        a.Deadline ??
        ""
    );
}

function getAssignmentTitle(a) {
    return (
        a.assignmentTitle ??
        a.title ??
        a.AssignmentTitle ??
        "Untitled Assignment"
    );
}

function getAssignmentDescription(a) {
    return (
        a.assignmentDescription ??
        a.description ??
        a.AssignmentDescription ??
        ""
    );
}

function getAssignmentId(a) {
    return (
        a.assignmentId ??
        a.id ??
        a.AssignmentId ??
        ""
    );
}

// =========================
// AUTH & INITIAL LOAD
// =========================

window.addEventListener("load", async () => {
    console.log("PAGE LOADED");

    initPasswordValidation();

    if (!globalToken && !DEV_MODE) {
        notify(
            "Session not found. Please login.",
            "warning"
        );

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


    document.getElementById("classSearch")
        ?.addEventListener("input", function (e) {
            const term =
                e.target.value.toLowerCase();

            const cards =
                document.querySelectorAll(".class-card");

            cards.forEach(card => {
                const name =
                    card.querySelector("strong")
                        ?.textContent
                        .toLowerCase() || "";

                card.style.display =
                    name.includes(term)
                        ? "flex"
                        : "none";
            });
        });

    document.getElementById("cancelModal")
        ?.addEventListener("click", () => {
            closeModal("createClassModal");
        });

    document.getElementById("cancelCreateClass")
        ?.addEventListener("click", () => {
            closeModal("createClassModal");
        });

    document.getElementById("cancelAssignmentModal")
        ?.addEventListener("click", () => {
            closeModal("createAssignmentModal");
        });

    document.querySelectorAll(".modal-overlay .cancel-btn")
        .forEach(btn => {
            btn.addEventListener("click", function () {
                this.closest(".modal-overlay")
                    .style.display = "none";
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

    const profileModal =
        document.getElementById("profilePanelModal");

    const profilePanel =
        document.querySelector(".profile-panel");

    profileModal?.addEventListener("click", (e) => {
        if (
            profilePanel &&
            !profilePanel.contains(e.target)
        ) {
            closeModal("profilePanelModal");
        }
    });

    window.addEventListener("click", (e) => {
        if (
            e.target.classList.contains("modal-overlay")
        ) {
            e.target.style.display = "none";
        }
    });

    prevBtn?.addEventListener("click", () => {
        currentDate.setMonth(
            currentDate.getMonth() - 1
        );

        renderCalendar();
    });

    nextBtn?.addEventListener("click", () => {
        currentDate.setMonth(
            currentDate.getMonth() + 1
        );

        renderCalendar();
    });

    document.getElementById("saveClassBtn")
        ?.addEventListener("click", createNewClass);

    document.getElementById("saveAssignmentBtn")
        ?.addEventListener("click", createNewAssignment);

    document.getElementById("updateAssignmentBtn")
        ?.addEventListener("click", sendUpdateAssignment);

    setupWeightListeners();
}

// =========================
// API FUNCTIONS
// =========================

async function fetchHomePageData(
    activePageNumber = activePage,
    completedPageNumber = completedPage
) {
    try {
        const [dashResponse, classesResponse] =
            await Promise.all([
                fetch(
                    `${API_BASE_URL}/dashboard?activePage=${activePageNumber}&completedPage=${completedPageNumber}&pageSize=${pageSize}`,
                    {
                        headers: getAuthHeaders()
                    }
                ),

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
                dashError ||
                classError ||
                "Failed to load homepage data.",
                "error"
            );

            return;
        }

        const dashData =
            await dashResponse.json();

        const classesData =
            await classesResponse.json();

        activePage =
            activePageNumber;

        completedPage =
            completedPageNumber;

        renderDashboard(dashData);
        renderPagination(dashData);
        renderClasses(classesData);

    } catch (error) {
        console.error(
            "HOME DATA ERROR:",
            error
        );

        notify(
            "Could not connect to server. Please check backend connection.",
            "error"
        );

        const activeContainer =
            document.getElementById("activeAssignmentsContainer");

        const classContainer =
            document.getElementById("classListContainer");

        if (activeContainer) {
            activeContainer.innerHTML =
                "<p style='color:red'>Failed to load data</p>";
        }

        if (classContainer) {
            classContainer.innerHTML =
                "<p style='color:red'>Failed to load classes</p>";
        }

    } finally {
        document
            .querySelectorAll(".loading, .spinner, .loader")
            .forEach(el => el.remove());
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
        notify(
            "Please fill in all required fields.",
            "warning"
        );
        return;
    }

    try {
        const response =
            await fetch(`${API_BASE_URL}/classes`, {
                method: "POST",
                headers: getAuthHeaders(true),
                body: JSON.stringify(payload)
            });

        if (
            response.status === 401 ||
            response.status === 403
        ) {
            handleUnauthorized();
            return;
        }

        if (response.ok) {
            notify(
                "Class successfully created.",
                "success"
            );

            closeModal("createClassModal");

            fetchHomePageData();

            return;
        }

        const errorText =
            await getErrorMessage(
                response,
                "Class could not be created."
            );

        notify(errorText, "error");

    } catch (error) {
        console.error(
            "Class create error:",
            error
        );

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
        notify(
            "Please select a deadline.",
            "warning"
        );
        return;
    }

    const parsedDate =
        new Date(deadlineInput);

    if (isNaN(parsedDate)) {
        notify(
            "Invalid deadline date.",
            "warning"
        );
        return;
    }

    const assignmentTitle =
        document.getElementById("assignTitle")
            ?.value.trim();

    const assignmentDescription =
        document.getElementById("assignDesc")
            ?.value.trim();

    const minWords =
        parseInt(
            document.getElementById("assignMinWords")?.value
        ) || 0;

    const maxWords =
        parseInt(
            document.getElementById("assignMaxWords")?.value
        ) || 0;

    const grammerWeight =
        parseInt(
            document.getElementById("weightGrammar")?.value
        ) || 0;

    const vocabularyWeight =
        parseInt(
            document.getElementById("weightVocab")?.value
        ) || 0;

    const organizationWeight =
        parseInt(
            document.getElementById("weightOrg")?.value
        ) || 0;

    const contentWeight =
        parseInt(
            document.getElementById("weightContent")?.value
        ) || 0;

    const mechanicsWeight =
        parseInt(
            document.getElementById("weightMechanics")?.value
        ) || 0;

    if (!assignmentTitle) {
        notify(
            "Assignment title is required.",
            "warning"
        );
        return;
    }

    if (!assignmentDescription) {
        notify(
            "Assignment description is required.",
            "warning"
        );
        return;
    }

    if (minWords > maxWords) {
        notify(
            "Minimum word count cannot be greater than maximum word count.",
            "warning"
        );
        return;
    }

    const payload = {
        assignmentTitle: assignmentTitle,
        assignmentDescription: assignmentDescription,
        deadline: deadlineInput,
        minWords: minWords,
        maxWords: maxWords,
        grammerWeight: grammerWeight,
        vocabularyWeight: vocabularyWeight,
        organizationWeight: organizationWeight,
        contentWeight: contentWeight,
        mechanicsWeight: mechanicsWeight,

        AssignmentTitle: assignmentTitle,
        AssignmentDescription: assignmentDescription,
       
        MinWordCount: minWords,
        MaxWordCount: maxWords,
        GrammarWeight: grammerWeight,
        VocabWeight: vocabularyWeight,
        OrganizationWeight: organizationWeight,
        ContentWeight: contentWeight,
        MechanicsWeight: mechanicsWeight
    };

    try {
        const response =
            await fetch(`${API_BASE_URL}/assignments`, {
                method: "POST",
                headers: getAuthHeaders(true),
                body: JSON.stringify(payload)
            });

        if (
            response.status === 401 ||
            response.status === 403
        ) {
            handleUnauthorized();
            return;
        }

        if (response.ok) {
            notify(
                "Assignment successfully created.",
                "success"
            );

            closeModal("createAssignmentModal");

            fetchHomePageData();

            return;
        }

        const errorText =
            await getErrorMessage(
                response,
                "Failed to create assignment."
            );

        notify(errorText, "error");

    } catch (error) {
        console.error(
            "Assignment create error:",
            error
        );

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
        document.getElementById("updateAssignId")
            ?.value;

    if (!assignmentId) {
        notify(
            "Assignment id not found.",
            "error"
        );
        return;
    }

    const deadlineInput =
        document.getElementById("updateAssignDeadline")
            ?.value;

    if (!deadlineInput) {
        notify(
            "Deadline is required.",
            "warning"
        );
        return;
    }

    const parsedDate =
        new Date(deadlineInput);

    if (isNaN(parsedDate)) {
        notify(
            "Invalid deadline date.",
            "warning"
        );
        return;
    }

    const assignmentTitle =
        document.getElementById("updateAssignTitle")
            ?.value.trim();

    const assignmentDescription =
        document.getElementById("updateAssignDesc")
            ?.value.trim();

    const minWords =
        parseInt(
            document.getElementById("updateAssignMinWords")?.value
        ) || 0;

    const maxWords =
        parseInt(
            document.getElementById("updateAssignMaxWords")?.value
        ) || 0;

    const grammerWeight =
        parseInt(
            document.getElementById("updateWeightGrammar")?.value
        ) || 0;

    const vocabularyWeight =
        parseInt(
            document.getElementById("updateWeightVocab")?.value
        ) || 0;

    const organizationWeight =
        parseInt(
            document.getElementById("updateWeightOrg")?.value
        ) || 0;

    const contentWeight =
        parseInt(
            document.getElementById("updateWeightContent")?.value
        ) || 0;

    const mechanicsWeight =
        parseInt(
            document.getElementById("updateWeightMechanics")?.value
        ) || 0;

    if (!assignmentTitle) {
        notify(
            "Assignment title is required.",
            "warning"
        );
        return;
    }

    if (!assignmentDescription) {
        notify(
            "Assignment description is required.",
            "warning"
        );
        return;
    }

    if (minWords > maxWords) {
        notify(
            "Minimum word count cannot be greater than maximum word count.",
            "warning"
        );
        return;
    }

    const payload = {
        assignmentTitle: assignmentTitle,
        assignmentDescription: assignmentDescription,
        deadline: deadlineInput,
        minWords: minWords,
        maxWords: maxWords,
        classId: 0,
        isDraft: false,
        grammerWeight: grammerWeight,
        vocabularyWeight: vocabularyWeight,
        organizationWeight: organizationWeight,
        contentWeight: contentWeight,
        mechanicsWeight: mechanicsWeight,

        title: assignmentTitle,
        description: assignmentDescription,
        minWordCount: minWords,
        maxWordCount: maxWords,
        grammarWeight: grammerWeight,
        vocabWeight: vocabularyWeight
    };

    try {
        const response =
            await fetch(
                `${API_BASE_URL}/assignments/${assignmentId}`,
                {
                    method: "PUT",
                    headers: getAuthHeaders(true),
                    body: JSON.stringify(payload)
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
            notify(
                "Assignment successfully updated.",
                "success"
            );

            closeModal("updateAssignmentModal");

            fetchHomePageData();

            return;
        }

        const errorText =
            await getErrorMessage(
                response,
                "Assignment could not be updated."
            );

        notify(errorText, "error");

    } catch (error) {
        console.error(
            "Update error:",
            error
        );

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
    const isConfirmed = await showConfirm(
            "Are you sure you want to close/delete this assignment?"
        );

    if (!isConfirmed) return;

    try {
        const response =
            await fetch(
                `${API_BASE_URL}/assignments/${assignmentId}`,
                {
                    method: "DELETE",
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

        if (response.ok) {
            notify(
                "Assignment closed successfully.",
                "success"
            );

            fetchHomePageData();

            return;
        }

        const errorText =
            await getErrorMessage(
                response,
                "Assignment could not be closed."
            );

        notify(errorText, "error");

    } catch (error) {
        console.error(
            "Delete error:",
            error
        );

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
        const response =
            await fetch(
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
            throw new Error(
                "Profile fetch failed"
            );
        }

        const data =
            await response.json();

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

        const profileFullName =
            document.getElementById("profileFullName");

        if (profileFullName) {
            profileFullName.textContent =
                "Profile could not load";
        }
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

    if (
        !currentPassword ||
        !newPassword ||
        !confirmPassword
    ) {
        notify(
            "Please fill all fields",
            "error"
        );
        return;
    }

    if (newPassword !== confirmPassword) {
        notify(
            "Passwords do not match",
            "error"
        );
        return;
    }

    try {
        const response =
            await fetch(
                "https://localhost:7007/api/UserAuth/change-password",
                {
                    method: "POST",
                    headers: getAuthHeaders(true),
                    body: JSON.stringify({
                        currentPassword: currentPassword,
                        newPassword: newPassword,
                        confirmNewPassword: confirmPassword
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
            notify(
                "Password updated successfully",
                "success"
            );

            document.getElementById("currentPassword").value = "";
            document.getElementById("newPassword").value = "";
            document.getElementById("confirmPassword").value = "";

        } else {
            const errorText =
                await getErrorMessage(
                    response,
                    "Password update failed"
                );

            notify(errorText, "error");
        }

    } catch (err) {
        console.error(err);

        notify(
            "Something went wrong",
            "error"
        );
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

    if (!activeContainer || !completedContainer) {
        return;
    }

    activeContainer.innerHTML = "";
    completedContainer.innerHTML = "";

    activeAssignmentsGlobal =
    (data.activeAssignments || [])
        .filter(isAssignmentActive);

const completedAssignments =
    data.completedAssignments || [];

    if (activeAssignmentsGlobal.length === 0) {
        activeContainer.innerHTML =
            "<p style='padding: 15px; color: #666;'>No active assignments found.</p>";
    }

    activeAssignmentsGlobal.forEach(a => {
        const assignmentId =
            getAssignmentId(a);

        const assignmentTitle =
            getAssignmentTitle(a);

        const assignmentDescription =
            getAssignmentDescription(a);

        const assignmentDeadline =
            getAssignmentDeadline(a);

        const deadlineDate =
            new Date(assignmentDeadline);

        const formattedDeadline =
            isNaN(deadlineDate)
                ? "-"
                : deadlineDate.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short"
                });

        activeContainer.innerHTML += `
            <div class="assignment">
                <div>
                    <strong>${escapeHtml(assignmentTitle)}</strong>
                    <p>Due: ${formattedDeadline}</p>
                </div>

                <div class="assignment-actions" style="display:flex; gap:10px;">
                    <button
                        class="action-update-btn draft-btn"
                        style="padding:5px 10px; font-size:13px;"
                        onclick="openUpdateModalWithData(
                            '${assignmentId}',
                            '${String(assignmentTitle).replace(/'/g, "\\'")}',
                            '${String(assignmentDescription || "").replace(/'/g, "\\'")}',
                            '${assignmentDeadline}',
                            ${getAssignmentMinWords(a)},
                            ${getAssignmentMaxWords(a)},
                            ${getGrammarWeight(a)},
                            ${getVocabularyWeight(a)},
                            ${getOrganizationWeight(a)},
                            ${getContentWeight(a)},
                            ${getMechanicsWeight(a)}
                        )">
                        ✏️ Update
                    </button>

                    <button
                        class="action-close-btn draft-btn"
                        style="padding:5px 10px; font-size:13px; color:#dc3545; border-color:#dc3545;"
                        onclick="deleteAssignment('${assignmentId}')">
                        🛑 Close
                    </button>
                </div>
            </div>
        `;
    });

    if (completedAssignments.length === 0) {
        completedContainer.innerHTML =
            "<p style='padding: 15px; color: #666;'>No completed assignments found.</p>";
    }

    completedAssignments.forEach(a => {
        const assignmentId =
            getAssignmentId(a);

        const assignmentTitle =
            getAssignmentTitle(a);

        completedContainer.innerHTML += `
            <div class="completed">
                <div>
                    ✅ ${escapeHtml(assignmentTitle)} – Completed
                </div>

                <button
                    class="action-grading-btn grading-btn"
                    onclick="window.location.href='blind-grading.html?assignmentId=${assignmentId}'">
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
                    style="cursor:pointer;">

                    <div>
                        <strong>${escapeHtml(c.className)}</strong>

                        <p>
                            ${
                                c.cefrLevel
                                    ? "Level: " + escapeHtml(c.cefrLevel)
                                    : escapeHtml(c.semester || "")
                            }
                        </p>
                    </div>

                    <span style="font-size:13px; font-weight:bold; color:#52B6BD;">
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
// PAGINATION
// =========================

function renderPagination(data) {
    const activeContainer =
        document.getElementById("activePagination");

    if (activeContainer) {
        activeContainer.innerHTML = "";

        const activeInfo =
            data.activePagination;

        if (
            activeInfo &&
            activeInfo.totalPages > 1
        ) {
            activeContainer.innerHTML += `
                <button
                    ${activeInfo.currentPage === 1 ? "disabled" : ""}
                    onclick="changeActivePage(${activeInfo.currentPage - 1})">
                    ◀
                </button>
            `;

            for (
                let i = 1;
                i <= activeInfo.totalPages;
                i++
            ) {
                activeContainer.innerHTML += `
                    <button
                        class="${i === activeInfo.currentPage ? "active-page-btn" : ""}"
                        onclick="changeActivePage(${i})">
                        ${i}
                    </button>
                `;
            }

            activeContainer.innerHTML += `
                <button
                    ${activeInfo.currentPage === activeInfo.totalPages ? "disabled" : ""}
                    onclick="changeActivePage(${activeInfo.currentPage + 1})">
                    ▶
                </button>
            `;
        }
    }

    const completedContainer =
        document.getElementById("completedPagination");

    if (completedContainer) {
        completedContainer.innerHTML = "";

        const completedInfo =
            data.completedPagination;

        if (
            completedInfo &&
            completedInfo.totalPages > 1
        ) {
            completedContainer.innerHTML += `
                <button
                    ${completedInfo.currentPage === 1 ? "disabled" : ""}
                    onclick="changeCompletedPage(${completedInfo.currentPage - 1})">
                    ◀
                </button>
            `;

            for (
                let i = 1;
                i <= completedInfo.totalPages;
                i++
            ) {
                completedContainer.innerHTML += `
                    <button
                        class="${i === completedInfo.currentPage ? "active-page-btn" : ""}"
                        onclick="changeCompletedPage(${i})">
                        ${i}
                    </button>
                `;
            }

            completedContainer.innerHTML += `
                <button
                    ${completedInfo.currentPage === completedInfo.totalPages ? "disabled" : ""}
                    onclick="changeCompletedPage(${completedInfo.currentPage + 1})">
                    ▶
                </button>
            `;
        }
    }
}

function changeActivePage(page) {
    fetchHomePageData(
        page,
        completedPage
    );
}

function changeCompletedPage(page) {
    fetchHomePageData(
        activePage,
        page
    );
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

    modal
        .querySelectorAll("input, textarea")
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
    content,
    mechanics
) {
    document.getElementById("updateAssignId").value =
        id ?? "";

    document.getElementById("updateAssignTitle").value =
        title ?? "";

    document.getElementById("updateAssignDesc").value =
        desc ?? "";

    document.getElementById("updateAssignDeadline").value =
        normalizeDateTimeLocal(deadline);

    document.getElementById("updateAssignMinWords").value =
        minWords ?? 0;

    document.getElementById("updateAssignMaxWords").value =
        maxWords ?? 0;

    document.getElementById("updateWeightGrammar").value =
        grammar ?? 0;

    document.getElementById("updateWeightVocab").value =
        vocab ?? 0;

    document.getElementById("updateWeightOrg").value =
        org ?? 0;

    document.getElementById("updateWeightContent").value =
        content ?? 0;

    const mechanicsInput =
        document.getElementById("updateWeightMechanics");

    if (mechanicsInput) {
        mechanicsInput.value =
            mechanics ?? 0;
    }

    openModal("updateAssignmentModal");

    updateWeightTotals();
}

// =========================
// WEIGHT TOTALS
// =========================

function setupWeightListeners() {
    [
        "weightGrammar",
        "weightVocab",
        "weightOrg",
        "weightContent",
        "weightMechanics",
        "updateWeightGrammar",
        "updateWeightVocab",
        "updateWeightOrg",
        "updateWeightContent",
        "updateWeightMechanics"
    ].forEach(id => {
        document.getElementById(id)
            ?.addEventListener("input", () => {
                const input =
                    document.getElementById(id);

                const modal =
                    input?.closest(".modal-overlay");

                if (modal) {
                    initWeightCalculation(modal);
                }

                updateWeightTotals();
            });
    });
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

    let total = 0;

    weightInputs.forEach(input => {
        total += parseInt(input.value) || 0;
    });

    const isValid =
        total === 100;

    if (totalDisplay) {
        totalDisplay.textContent =
            `Total: ${total}%`;

        totalDisplay.style.color =
            isValid
                ? "#1A1F51"
                : "red";
    }

    if (errorMessage) {
        errorMessage.style.display =
            isValid
                ? "none"
                : "block";
    }

    if (saveBtn) {
        saveBtn.disabled =
            !isValid;

        saveBtn.style.opacity =
            isValid
                ? "1"
                : "0.5";

        saveBtn.style.cursor =
            isValid
                ? "pointer"
                : "not-allowed";
    }
}

function updateWeightTotals() {
    const updateModal =
        document.getElementById("updateAssignmentModal");

    if (updateModal) {
        initWeightCalculation(updateModal);
    }

    const createModal =
        document.getElementById("createAssignmentModal");

    if (createModal) {
        initWeightCalculation(createModal);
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

    daysHeader.forEach(dayName => {
        const div =
            document.createElement("div");

        div.classList.add("calendar-day-header");

        div.textContent =
            dayName;

        calendar.appendChild(div);
    });

    const year =
        currentDate.getFullYear();

    const month =
        currentDate.getMonth();

    if (monthYear) {
        monthYear.textContent =
            `${monthNames[month]} ${year}`;
    }

    const firstDayIndex =
        new Date(year, month, 1).getDay();

    const daysInMonth =
        new Date(year, month + 1, 0).getDate();

    for (
        let i = 0;
        i < firstDayIndex;
        i++
    ) {
        const emptyDiv =
            document.createElement("div");

        emptyDiv.classList.add(
            "day",
            "empty"
        );

        calendar.appendChild(emptyDiv);
    }

    for (
        let i = 1;
        i <= daysInMonth;
        i++
    ) {
        const day =
            document.createElement("div");

        day.classList.add("day");

        const today =
            new Date();

        if (
            today.getFullYear() === year &&
            today.getMonth() === month &&
            today.getDate() === i
        ) {
            day.classList.add("today");
        }

        const dateNum =
            document.createElement("span");

        dateNum.classList.add(
            "calendar-date-number",
            "day-number"
        );

        dateNum.textContent =
            i;

        day.appendChild(dateNum);

        const dayAssignments =
            activeAssignmentsGlobal.filter(a => {
                const deadlineValue =
                    getAssignmentDeadline(a);

                if (!deadlineValue) return false;

                const deadline =
                    new Date(deadlineValue);

                return (
                    deadline.getFullYear() === year &&
                    deadline.getMonth() === month &&
                    deadline.getDate() === i
                );
            });

        if (dayAssignments.length > 0) {
            day.classList.add("has-assignment");

            const badge =
                document.createElement("button");

            badge.type =
                "button";

            badge.classList.add(
                "calendar-assignment-badge",
                "assignment-badge"
            );

            badge.textContent =
                dayAssignments.length === 1
                    ? "1 assign..."
                    : `${dayAssignments.length} assign...`;

            badge.addEventListener("click", (e) => {
                e.stopPropagation();

                openTeacherCalendarPopup(
                    i,
                    month,
                    year,
                    dayAssignments
                );
            });

            day.appendChild(badge);

            day.style.cursor =
                "pointer";

            day.addEventListener("click", () => {
                openTeacherCalendarPopup(
                    i,
                    month,
                    year,
                    dayAssignments
                );
            });
        }

        calendar.appendChild(day);
    }
}

// =========================
// TEACHER CALENDAR POPUP
// =========================

function openTeacherCalendarPopup(
    day,
    month,
    year,
    assignments
) {
    const overlay =
        document.getElementById("teacherCalendarPopup");

    const title =
        document.getElementById("teacherPopupTitle");

    const subtitle =
        document.getElementById("teacherPopupSubtitle");

    const list =
        document.getElementById("teacherPopupList");

    if (
        overlay &&
        title &&
        subtitle &&
        list
    ) {
        const selectedDate =
            new Date(year, month, day);

        title.textContent =
            selectedDate.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric"
            });

        subtitle.textContent =
            `${assignments.length} assignment${assignments.length > 1 ? "s are" : " is"} due on this day.`;

        list.innerHTML =
            "";

        assignments.forEach(a => {
            const assignmentId =
                getAssignmentId(a);

            const assignmentTitle =
                getAssignmentTitle(a);

            const deadline =
                getAssignmentDeadline(a);

            list.innerHTML += `
                <div class="teacher-popup-assignment-card">
                    <h4>${escapeHtml(assignmentTitle)}</h4>

                    <p>
                        Due: ${formatTeacherCalendarDate(deadline)}
                    </p>

                    <button type="button"
                            onclick="openTeacherAssignmentUpdate('${assignmentId}')">
                        Click to open
                    </button>
                </div>
            `;
        });

        overlay.classList.add("active");

        return;
    }

    openAssignmentPopup(
        day,
        month,
        year,
        assignments
    );
}

function closeTeacherCalendarPopup() {
    const overlay =
        document.getElementById("teacherCalendarPopup");

    if (overlay) {
        overlay.classList.remove("active");
    }
}

function openTeacherAssignmentUpdate(assignmentId) {
    closeTeacherCalendarPopup();

    const assignment =
        activeAssignmentsGlobal.find(a =>
            String(getAssignmentId(a)) === String(assignmentId)
        );

    if (!assignment) {
        notify(
            "Assignment data could not be found.",
            "error"
        );
        return;
    }

    openUpdateModalWithData(
        getAssignmentId(assignment),
        String(getAssignmentTitle(assignment)).replace(/'/g, "\\'"),
        String(getAssignmentDescription(assignment)).replace(/'/g, "\\'"),
        getAssignmentDeadline(assignment),
        getAssignmentMinWords(assignment),
        getAssignmentMaxWords(assignment),
        getGrammarWeight(assignment),
        getVocabularyWeight(assignment),
        getOrganizationWeight(assignment),
        getContentWeight(assignment),
        getMechanicsWeight(assignment)
    );
}

function formatTeacherCalendarDate(value) {
    if (!value) return "-";

    const date =
        new Date(value);

    if (isNaN(date)) return "-";

    return date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

// =========================
// FALLBACK CALENDAR POPUP
// =========================

function openAssignmentPopup(
    day,
    month,
    year,
    assignments
) {
    const existing =
        document.getElementById("calendarPopupOverlay");

    if (existing) {
        existing.remove();
    }

    const overlay =
        document.createElement("div");

    overlay.id =
        "calendarPopupOverlay";

    overlay.innerHTML = `
        <div class="calendar-popup">

            <button class="calendar-popup-close">
                ✕
            </button>

            <div class="calendar-popup-header">

                <div class="calendar-popup-icon">
                    📅
                </div>

                <div>
                    <h2>
                        ${monthNames[month]} ${day}, ${year}
                    </h2>

                    <p>
                        ${assignments.length} assignment${assignments.length > 1 ? "s" : ""} due on this day.
                    </p>
                </div>

            </div>

            <div class="calendar-popup-list">
                ${assignments.map(a => `
                    <div class="popup-assignment-card">

                        <h3>
                            ${escapeHtml(getAssignmentTitle(a))}
                        </h3>

                        <p class="popup-date">
                            Due: ${formatTeacherCalendarDate(getAssignmentDeadline(a))}
                        </p>

                        <p class="popup-description">
                            ${escapeHtml(getAssignmentDescription(a) || "No description")}
                        </p>

                    </div>
                `).join("")}
            </div>

        </div>
    `;

    document.body.appendChild(overlay);

    overlay
        .querySelector(".calendar-popup-close")
        .addEventListener("click", () => {
            overlay.remove();
        });

    overlay.addEventListener("click", (e) => {
        if (e.target.id === "calendarPopupOverlay") {
            overlay.remove();
        }
    });
}

// =========================
// TOAST
// =========================

function showToast(message, type = "success") {
    const toast =
        document.createElement("div");

    toast.textContent =
        message;

    toast.style.position =
        "fixed";

    toast.style.top =
        "20px";

    toast.style.right =
        "20px";

    toast.style.padding =
        "12px 18px";

    toast.style.borderRadius =
        "8px";

    toast.style.color =
        "#fff";

    toast.style.fontSize =
        "14px";

    toast.style.zIndex =
        "9999";

    toast.style.boxShadow =
        "0 4px 10px rgba(0,0,0,0.2)";

    toast.style.transition =
        "0.3s ease";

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
        toast.style.opacity =
            "0";

        setTimeout(() => {
            toast.remove();
        }, 300);

    }, 2500);
}

// =========================
// PASSWORD VALIDATION
// =========================

function initPasswordValidation() {
    const newPasswordInput =
        document.getElementById("newPassword");

    const confirmPasswordInput =
        document.getElementById("confirmPassword");

    if (
        !newPasswordInput ||
        !confirmPasswordInput
    ) {
        return;
    }

    function validatePassword() {
        const password =
            newPasswordInput.value;

        const hasLength =
            password.length >= 8;

        const hasUpperLower =
            /[a-z]/.test(password) &&
            /[A-Z]/.test(password);

        const hasNumber =
            /\d/.test(password);

        const hasSpecial =
            /[!@#$%^&*(),.?":{}|<>]/.test(password);

        updateRule(
            "ruleLength",
            hasLength
        );

        updateRule(
            "ruleUpperLower",
            hasUpperLower
        );

        updateRule(
            "ruleNumber",
            hasNumber
        );

        updateRule(
            "ruleSpecial",
            hasSpecial
        );
    }

    function updateRule(ruleId, valid) {
        const rule =
            document.getElementById(ruleId);

        if (!rule) return;

        if (valid) {
            rule.classList.add("valid");
        } else {
            rule.classList.remove("valid");
        }
    }

    newPasswordInput.addEventListener(
        "input",
        validatePassword
    );

    confirmPasswordInput.addEventListener("input", () => {
        if (
            confirmPasswordInput.value &&
            newPasswordInput.value !== confirmPasswordInput.value
        ) {
            confirmPasswordInput.style.border =
                "1px solid #dc3545";
        } else {
            confirmPasswordInput.style.border =
                "1px solid #ccc";
        }
    });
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
