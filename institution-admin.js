const token = localStorage.getItem("token");

if (!token) {
    window.location.replace("log.html");
}

try {
    const payload = JSON.parse(atob(token.split(".")[1]));

    const role =
        payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
        payload["role"];

    if (role !== "Admin" && role !== "Kurum Admini") {
        localStorage.removeItem("token");
        window.location.replace("log.html");
    }

} catch {
    localStorage.removeItem("token");
    window.location.replace("log.html");
}

document.addEventListener("DOMContentLoaded", () => {
    const BASE_URL = "https://localhost:7007/api/institution-admin";
    const AUTH_URL = "https://localhost:7007/api/UserAuth";

    const paginationUI = document.getElementById("pagination");

    let appState = {
        currentView: localStorage.getItem("institution_view") || "faculty",
        faculty: [],
        students: [],
        classes: [],
        currentPage: 1,
        pageSize: 10,
        totalPages: 1
    };

    const tableBody = document.getElementById("mainTableBody");
    const tableHeader = document.getElementById("tableHeader");
    const tableTitle = document.getElementById("tableTitle");
    const exportExcelBtn = document.getElementById("exportExcelBtn");
    const searchInput = document.getElementById("mainSearch");

    const countFacultyUI = document.querySelector("#showFaculty .stat-number");
    const countStudentsUI = document.querySelector("#showStudents .stat-number");
    const countClassesUI = document.querySelector("#showClasses .stat-number");

    const modal = document.getElementById("confirmModal");
    const confirmBtn = document.getElementById("confirmDelete");
    const cancelBtn = document.getElementById("cancelDelete");

    const openAccountSettingsBtn = document.getElementById("openAccountSettings");
    const closeAccountSettingsBtn = document.getElementById("closeAccountSettings");
    const accountSettingsModal = document.getElementById("accountSettingsModal");
    const updatePasswordBtn = document.getElementById("updatePasswordBtn");
    const newPasswordInput = document.getElementById("newPassword");

    let deleteId = null;

    function notify(message, type = "info") {
        if (typeof showToast === "function") {
            showToast(message, type);
        } else {
            alert(message);
        }
    }

    function getToken() {
        const token = localStorage.getItem("token");

        if (!token) {
            window.location.href = "log.html";
            return null;
        }

        return token;
    }

    async function apiFetch(endpoint, method = "GET", body = null) {
        const token = getToken();
        if (!token) return null;

        const options = {
            method,
            headers: {
                Authorization: `Bearer ${token}`
            }
        };

        if (body) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, options);

            if (response.status === 401 || response.status === 403) {
                localStorage.clear();
                notify("Session expired. Please login again.", "warning");

                setTimeout(() => {
                    window.location.href = "log.html";
                }, 1200);

                return null;
            }

            if (!response.ok) {
                let errorMessage = `HTTP ${response.status}`;

                try {
                    const errorData = await response.json();
                    errorMessage =
                        errorData.message ||
                        errorData.error ||
                        JSON.stringify(errorData);
                } catch {
                    errorMessage = await response.text();
                }

                notify(errorMessage || "Unexpected server error.", "error");
                return null;
            }

            const contentType = response.headers.get("content-type");

            if (contentType && contentType.includes("application/json")) {
                return await response.json();
            }

            return true;

        } catch (error) {
            console.error("API ERROR:", error);
            notify("Could not connect to server. Please check backend connection.", "error");
            return null;
        }
    }

    async function loadMe() {
        const token = getToken();
        if (!token) return;

        try {
            const response = await fetch(`${AUTH_URL}/me`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (response.status === 401 || response.status === 403) {
                localStorage.clear();
                notify("Session expired. Please login again.", "warning");

                setTimeout(() => {
                    window.location.href = "log.html";
                }, 1200);

                return;
            }

            if (!response.ok) {
                notify("Institution information could not be loaded.", "error");
                return;
            }

            const data = await response.json();

            const institutionUI = document.getElementById("institutionName");

            if (institutionUI) {
                institutionUI.innerText = data.institutionName || "Unknown Institution";
            }

            const fullName =
                data.fullName ||
                data.name ||
                `${data.userName ?? ""} ${data.userSurname ?? ""}`.trim() ||
                "Institution Admin";

            const email =
                data.email ||
                data.userEmail ||
                "-";

            const initials = getInitials(fullName);

            const modalUserName = document.getElementById("modalUserName");
            const modalUserEmail = document.getElementById("modalUserEmail");
            const modalUserAvatar = document.getElementById("modalUserAvatar");

            if (modalUserName) modalUserName.innerText = fullName;
            if (modalUserEmail) modalUserEmail.innerText = email;
            if (modalUserAvatar) modalUserAvatar.innerText = initials;

        } catch (err) {
            console.error("ME ERROR:", err);
            notify("Could not load account information.", "error");
        }
    }

    function getInitials(name) {
        return String(name || "IA")
            .trim()
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map(x => x[0].toUpperCase())
            .join("") || "IA";
    }

    function getId(item) {
        return item.id ?? item.studentId ?? item.teacherId ?? item.userId;
    }

    function setActive(id) {
        document.querySelectorAll(".clickable-card")
            .forEach(card => card.classList.remove("active-card"));

        document.getElementById(id)?.classList.add("active-card");
    }

    function syncActiveUI() {
        if (appState.currentView === "faculty") setActive("showFaculty");
        if (appState.currentView === "students") setActive("showStudents");
        if (appState.currentView === "classes") setActive("showClasses");
    }

    async function initApp() {
        syncActiveUI();
        await loadMe();

        const facultyCount = await apiFetch("/teachers/count");
        const studentsCount = await apiFetch("/students/count");
        const classesCount = await apiFetch("/classes/count");

        if (countFacultyUI) countFacultyUI.innerText = facultyCount ?? 0;
        if (countStudentsUI) countStudentsUI.innerText = studentsCount ?? 0;
        if (countClassesUI) countClassesUI.innerText = classesCount ?? 0;

        await loadData(appState.currentView);
    }

    async function loadData(viewType) {
        if (paginationUI) paginationUI.innerHTML = "";

        appState.currentView = viewType;
        localStorage.setItem("institution_view", viewType);

        if (searchInput) searchInput.value = "";

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-4">
                    <div class="spinner-border text-primary"></div>
                </td>
            </tr>
        `;

        const endpoint =
            `/${viewType === "faculty" ? "teachers" : viewType}?page=${appState.currentPage}&pageSize=${appState.pageSize}`;

        const response = await apiFetch(endpoint);

        if (!response) {
            appState[viewType] = [];
            renderTable();
            return;
        }

        if (Array.isArray(response)) {
            appState[viewType] = response;
            appState.totalPages = 1;
        } else {
            appState[viewType] = response.items ?? [];
            appState.totalPages =
                response.totalPages ??
                Math.ceil((response.totalCount ?? 0) / appState.pageSize) ??
                1;

            appState.currentPage = response.pageNumber ?? appState.currentPage;
        }

        renderTable();
    }

    function updateHeaders() {
        if (appState.currentView === "faculty") {
            tableHeader.innerHTML = `
                <tr>
                    <th>Teacher</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th class="text-end">Actions</th>
                </tr>
            `;
            tableTitle.innerText = "Active Teachers";
        }

        if (appState.currentView === "students") {
            tableHeader.innerHTML = `
                <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Class</th>
                    <th class="text-end">Actions</th>
                </tr>
            `;
            tableTitle.innerText = "Active Students";
        }

        if (appState.currentView === "classes") {
            tableHeader.innerHTML = `
                <tr>
                    <th>Class</th>
                    <th>Teacher</th>
                    <th>Student Count</th>
                </tr>
            `;
            tableTitle.innerText = "Active Classes";
        }
    }

    function renderTable(searchTerm = "") {
        updateHeaders();

        let list = appState[appState.currentView] || [];

        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();

            list = list.filter(item => {
                let searchableText = "";

                if (appState.currentView === "faculty") {
                    searchableText =
                        (item.name ?? `${item.firstName ?? ""} ${item.lastName ?? ""}`).toLowerCase();
                }

                if (appState.currentView === "students") {
                    searchableText =
                        (item.name ?? `${item.firstName ?? ""} ${item.lastName ?? ""}`).toLowerCase() +
                        " " +
                        (item.className ?? "").toLowerCase();
                }

                if (appState.currentView === "classes") {
                    searchableText =
                        (item.className ?? "").toLowerCase() +
                        " " +
                        (item.teacherName ?? "").toLowerCase();
                }

                return searchableText.includes(term);
            });
        }

        if (!list.length) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-4">No data found</td>
                </tr>
            `;

            if (paginationUI) paginationUI.innerHTML = "";
            return;
        }

        tableBody.innerHTML = list.map(item => {
            const id = getId(item);
            const name = item.name || `${item.firstName ?? ""} ${item.lastName ?? ""}`.trim();
            const email = item.email || "-";
            const status = item.status || "Active";

            if (appState.currentView === "faculty") {
                return `
                    <tr>
                        <td><strong>${name || "-"}</strong></td>
                        <td>${email}</td>
                        <td><span class="badge bg-success">${status}</span></td>
                        <td class="text-end">
                            <button class="delete-btn icon-btn btn btn-sm btn-outline-danger" data-id="${id}">
                                <i class="bi bi-trash3"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }

            if (appState.currentView === "students") {
                return `
                    <tr>
                        <td><strong>${name || "-"}</strong></td>
                        <td>${email}</td>
                        <td><span class="badge bg-info">${status}</span></td>
                        <td>${item.className || "-"}</td>
                        <td class="text-end">
                            <button class="delete-btn icon-btn btn btn-sm btn-outline-danger" data-id="${id}">
                                <i class="bi bi-trash3"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }

            if (appState.currentView === "classes") {
                return `
                    <tr>
                        <td><strong>${item.className ?? "-"}</strong></td>
                        <td>${item.teacherName ?? "-"}</td>
                        <td>
                            <span class="badge bg-secondary">
                                ${item.studentCount ?? 0} Students
                            </span>
                        </td>
                    </tr>
                `;
            }

            return "";
        }).join("");

        renderPagination();
    }

    function renderPagination() {
        if (!paginationUI) return;

        if (!appState.totalPages || appState.totalPages <= 1) {
            paginationUI.innerHTML = "";
            return;
        }

        let buttons = "";

        buttons += `
            <button class="btn btn-outline-primary mx-1"
                ${appState.currentPage === 1 ? "disabled" : ""}
                data-page="${appState.currentPage - 1}">
                &laquo;
            </button>
        `;

        for (let i = 1; i <= appState.totalPages; i++) {
            buttons += `
                <button
                    class="btn ${i === appState.currentPage ? "btn-primary active" : "btn-outline-primary"} mx-1"
                    data-page="${i}">
                    ${i}
                </button>
            `;
        }

        buttons += `
            <button class="btn btn-outline-primary mx-1"
                ${appState.currentPage === appState.totalPages ? "disabled" : ""}
                data-page="${appState.currentPage + 1}">
                &raquo;
            </button>
        `;

        paginationUI.innerHTML = buttons;
    }

    function openModal(id) {
        deleteId = id;
        modal?.classList.add("active");
    }

    function closeModal() {
        deleteId = null;
        modal?.classList.remove("active");
    }

    if (cancelBtn) {
        cancelBtn.onclick = closeModal;
    }

    if (modal) {
        modal.addEventListener("click", e => {
            if (e.target === modal) closeModal();
        });
    }

    tableBody.addEventListener("click", e => {
        const btn = e.target.closest(".delete-btn");
        if (!btn) return;

        const id = btn.dataset.id;

        if (!id) {
            notify("ID not found.", "error");
            return;
        }

        openModal(id);
    });

    if (confirmBtn) {
        confirmBtn.onclick = async () => {
            if (!deleteId) {
                notify("Delete id not found.", "error");
                return;
            }

            const endpoint =
                appState.currentView === "faculty"
                    ? `/teachers/${deleteId}`
                    : `/students/${deleteId}`;

            const ok = await apiFetch(endpoint, "DELETE");

            if (ok) {
                appState[appState.currentView] =
                    appState[appState.currentView].filter(x => getId(x) != deleteId);

                renderTable(searchInput.value);
                notify("Deleted successfully.", "success");
            } else {
                notify("Delete failed.", "error");
            }

            closeModal();
        };
    }

    if (exportExcelBtn) {
        exportExcelBtn.addEventListener("click", async () => {
            const endpoint =
                appState.currentView === "faculty"
                    ? `/teachers/export?page=${appState.currentPage}&pageSize=${appState.pageSize}`
                    : appState.currentView === "students"
                        ? `/students/export-current?page=${appState.currentPage}&pageSize=${appState.pageSize}`
                        : `/classes/export?page=${appState.currentPage}&pageSize=${appState.pageSize}`;

            const token = getToken();
            if (!token) return;

            try {
                const res = await fetch(`${BASE_URL}${endpoint}`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                if (res.status === 401 || res.status === 403) {
                    localStorage.clear();
                    notify("Session expired. Please login again.", "warning");

                    setTimeout(() => {
                        window.location.href = "log.html";
                    }, 1200);

                    return;
                }

                if (!res.ok) {
                    notify("Export failed.", "error");
                    return;
                }

                const blob = await res.blob();
                const url = URL.createObjectURL(blob);

                const a = document.createElement("a");
                a.href = url;
                a.download = "export.xlsx";
                document.body.appendChild(a);
                a.click();
                a.remove();

                URL.revokeObjectURL(url);

                notify("Export downloaded successfully.", "success");

            } catch (err) {
                console.error("EXPORT ERROR:", err);
                notify("Export failed. Please check backend connection.", "error");
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", e => {
            renderTable(e.target.value);
        });
    }

    document.getElementById("showFaculty").onclick = () => {
        appState.currentPage = 1;
        setActive("showFaculty");
        loadData("faculty");
    };

    document.getElementById("showStudents").onclick = () => {
        appState.currentPage = 1;
        setActive("showStudents");
        loadData("students");
    };

    document.getElementById("showClasses").onclick = () => {
        appState.currentPage = 1;
        setActive("showClasses");
        loadData("classes");
    };

    if (paginationUI) {
        paginationUI.addEventListener("click", async e => {
            const btn = e.target.closest("button");
            if (!btn || btn.disabled) return;

            const page = Number(btn.dataset.page);

            if (!page || page === appState.currentPage) return;

            appState.currentPage = page;

            await loadData(appState.currentView);

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    }

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.onclick = () => {
            localStorage.clear();
            window.location.href = "log.html";
        };
    }

    if (openAccountSettingsBtn) {
        openAccountSettingsBtn.addEventListener("click", () => {
            if (accountSettingsModal) {
                accountSettingsModal.style.display = "flex";
            }
        });
    }

    if (closeAccountSettingsBtn) {
        closeAccountSettingsBtn.addEventListener("click", () => {
            if (accountSettingsModal) {
                accountSettingsModal.style.display = "none";
            }
        });
    }

    window.addEventListener("click", e => {
        if (e.target.classList.contains("account-modal-overlay")) {
            e.target.style.display = "none";
        }
    });

    function validatePasswordRules() {
        const password = document.getElementById("newPassword")?.value || "";

        setRule("ruleLength", password.length >= 8);
        setRule("ruleCase", /[a-z]/.test(password) && /[A-Z]/.test(password));
        setRule("ruleNumber", /\d/.test(password));
        setRule("ruleSpecial", /[^A-Za-z0-9]/.test(password));
    }

    function setRule(id, valid) {
        const el = document.getElementById(id);
        if (!el) return;

        el.textContent = `${valid ? "●" : "○"} ${el.textContent.replace(/^[●○]\s*/, "")}`;
        el.classList.toggle("valid", valid);
    }

    if (newPasswordInput) {
        newPasswordInput.addEventListener("input", validatePasswordRules);
    }

    async function changePassword() {
        const currentPassword = document.getElementById("currentPassword")?.value.trim();
        const newPassword = document.getElementById("newPassword")?.value.trim();
        const confirmPassword = document.getElementById("confirmPassword")?.value.trim();

        if (!currentPassword || !newPassword || !confirmPassword) {
            notify("Please fill all password fields.", "warning");
            return;
        }

        if (newPassword !== confirmPassword) {
            notify("New password and confirm password do not match.", "warning");
            return;
        }

        const token = getToken();
        if (!token) return;

        try {
            const response = await fetch(`${AUTH_URL}/change-password`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword,
                    confirmNewPassword: confirmPassword
                })
            });

            if (response.status === 401 || response.status === 403) {
                localStorage.clear();
                notify("Session expired. Please login again.", "warning");

                setTimeout(() => {
                    window.location.href = "log.html";
                }, 1200);

                return;
            }

            if (!response.ok) {
                let errorMessage = "Password could not be changed.";

                try {
                    const errorData = await response.json();
                    errorMessage =
                        errorData.message ||
                        errorData.error ||
                        JSON.stringify(errorData);
                } catch {
                    errorMessage = await response.text();
                }

                notify(errorMessage || "Password could not be changed.", "error");
                return;
            }

            notify("Password updated successfully.", "success");

            document.getElementById("currentPassword").value = "";
            document.getElementById("newPassword").value = "";
            document.getElementById("confirmPassword").value = "";

            validatePasswordRules();

            if (accountSettingsModal) {
                accountSettingsModal.style.display = "none";
            }

        } catch (err) {
            console.error("CHANGE PASSWORD ERROR:", err);
            notify("Server connection failed.", "error");
        }
    }

    if (updatePasswordBtn) {
        updatePasswordBtn.addEventListener("click", changePassword);
    }

    const addTeacherForm = document.getElementById("addTeacherForm");

    if (addTeacherForm) {
        addTeacherForm.addEventListener("submit", async e => {
            e.preventDefault();

            const firstName = document.getElementById("tFirstName").value.trim();
            const lastName = document.getElementById("tLastName").value.trim();
            const email = document.getElementById("tEmail").value.trim();

            if (!firstName || !lastName || !email) {
                notify("Please fill all fields.", "warning");
                return;
            }

            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(email)) {
                notify("Please enter a valid email address.", "warning");
                return;
            }

            const token = getToken();
            if (!token) return;

            const body = {
                email,
                name: firstName,
                surname: lastName,
                institutionId: 0
            };

            try {
                const response = await fetch(`${AUTH_URL}/invite`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(body)
                });

                if (response.status === 401 || response.status === 403) {
                    localStorage.clear();
                    notify("Session expired. Please login again.", "warning");

                    setTimeout(() => {
                        window.location.href = "log.html";
                    }, 1200);

                    return;
                }

                if (!response.ok) {
                    let errorMessage = `HTTP ${response.status}`;

                    try {
                        const errorData = await response.json();
                        errorMessage =
                            errorData.message ||
                            errorData.error ||
                            JSON.stringify(errorData);
                    } catch {
                        errorMessage = await response.text();
                    }

                    notify(errorMessage || "Failed to send invite.", "error");
                    return;
                }

                notify("Invite sent successfully.", "success");

                addTeacherForm.reset();

                const modalEl = document.getElementById("addTeacherModal");

                if (modalEl && typeof bootstrap !== "undefined") {
                    const modalInstance =
                        bootstrap.Modal.getInstance(modalEl) ||
                        new bootstrap.Modal(modalEl);

                    modalInstance.hide();
                }

                if (appState.currentView === "faculty") {
                    loadData("faculty");
                }

            } catch (err) {
                console.error("INVITE ERROR:", err);
                notify("Failed to send invite. Please check backend connection.", "error");
            }
        });
    }

    initApp();
});