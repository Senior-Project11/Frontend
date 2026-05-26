const API_BASE_URL = "https://localhost:7007/api/admin";
const AUTH_API_URL = "https://localhost:7007/api/UserAuth";

const globalToken = localStorage.getItem("token");

if (!globalToken) {
    window.location.replace("log.html");
}

try {
    const payload = JSON.parse(atob(globalToken.split(".")[1]));

    const role =
        payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
        payload["role"];

    if (role !== "Admin") {
        localStorage.removeItem("token");
        window.location.replace("log.html");
    }
}
catch {
    localStorage.removeItem("token");
    window.location.replace("log.html");
}

let currentSection = "dashboard";
let usersPage = 1;
let institutionsPage = 1;
let adminsPage = 1;

let usersTotalPages = 1;
let institutionsTotalPages = 1;
let adminsTotalPages = 1;

const pageSize = 10;

function notify(message, type = "info") {
    if (typeof showToast === "function") {
        showToast(message, type);
    } else {
        alert(message);
    }
}

document.addEventListener("DOMContentLoaded", async function () {
    if (!globalToken) {
        window.location.href = "log.html";
        return;
    }

    await fetchCurrentUser();

    await fetchAdminDashboard();
    await loadFilters();

    await fetchUsers();
    await fetchInstitutions();
    await fetchInstitutionAdmins();

    setupEvents();
});

function setupEvents() {
    document.getElementById("openAddInstModal")?.addEventListener("click", () => openModal("addInstModal"));
    document.getElementById("cancelAddInst")?.addEventListener("click", () => closeModal("addInstModal"));
    document.getElementById("saveInstBtn")?.addEventListener("click", createInstitution);

    document.getElementById("cancelUpdateInst")?.addEventListener("click", () => closeModal("updateInstModal"));
    document.getElementById("updateInstBtn")?.addEventListener("click", updateInstitution);

    document.getElementById("openInviteAdminModal")?.addEventListener("click", () => openModal("inviteAdminModal"));
    document.getElementById("cancelInviteAdmin")?.addEventListener("click", () => closeModal("inviteAdminModal"));
    document.getElementById("sendInviteAdminBtn")?.addEventListener("click", inviteNewAdmin);

    document.getElementById("openAccountSettings")?.addEventListener("click", () => {
        document.getElementById("accountSettingsModal").style.display = "flex";
    });

    document.getElementById("closeAccountSettings")?.addEventListener("click", () => {
        document.getElementById("accountSettingsModal").style.display = "none";
    });

    document.getElementById("logoutBtn")?.addEventListener("click", () => {
        localStorage.removeItem("token");
        window.location.href = "log.html";
    });

    document.getElementById("updatePasswordBtn")?.addEventListener("click", changePassword);
    document.getElementById("newPassword")?.addEventListener("input", validatePasswordRules);

    document.getElementById("userSearch")?.addEventListener("input", debounce(() => {
        usersPage = 1;
        fetchUsers();
    }, 400));

    document.getElementById("institutionSearch")?.addEventListener("input", debounce(() => {
        institutionsPage = 1;
        fetchInstitutions();
    }, 400));

    document.getElementById("adminSearch")?.addEventListener("input", debounce(() => {
        adminsPage = 1;
        fetchInstitutionAdmins();
    }, 400));

    document.getElementById("filterRole")?.addEventListener("change", () => {
        usersPage = 1;
        fetchUsers();
    });

    document.getElementById("filterInst")?.addEventListener("change", () => {
        usersPage = 1;
        fetchUsers();
    });

    document.getElementById("adminFilterInst")?.addEventListener("change", () => {
        adminsPage = 1;
        fetchInstitutionAdmins();
    });

    document.getElementById("userPrevBtn")?.addEventListener("click", () => {
        if (usersPage > 1) {
            usersPage--;
            fetchUsers();
        }
    });

    document.getElementById("userNextBtn")?.addEventListener("click", () => {
        if (usersPage < usersTotalPages) {
            usersPage++;
            fetchUsers();
        }
    });

    document.getElementById("instPrevBtn")?.addEventListener("click", () => {
        if (institutionsPage > 1) {
            institutionsPage--;
            fetchInstitutions();
        }
    });

    document.getElementById("instNextBtn")?.addEventListener("click", () => {
        if (institutionsPage < institutionsTotalPages) {
            institutionsPage++;
            fetchInstitutions();
        }
    });

    document.getElementById("adminPrevBtn")?.addEventListener("click", () => {
        if (adminsPage > 1) {
            adminsPage--;
            fetchInstitutionAdmins();
        }
    });

    document.getElementById("adminNextBtn")?.addEventListener("click", () => {
        if (adminsPage < adminsTotalPages) {
            adminsPage++;
            fetchInstitutionAdmins();
        }
    });

    window.addEventListener("click", e => {
        if (e.target.classList.contains("modal-overlay")) {
            e.target.style.display = "none";
        }

        if (e.target.classList.contains("account-modal-overlay")) {
            e.target.style.display = "none";
        }
    });
}

async function apiFetch(url, options = {}) {
    try {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Authorization": `Bearer ${globalToken}`,
                ...(options.headers || {})
            }
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("token");
            notify("Session expired. Please login again.", "warning");

            setTimeout(() => {
                window.location.href = "log.html";
            }, 1200);

            return { success: false, message: "Unauthorized" };
        }

        if (!response.ok) {
            let message = `HTTP error: ${response.status}`;

            try {
                const errorData = await response.json();
                message = errorData.message || errorData.error || JSON.stringify(errorData);
            } catch {
                message = await response.text();
            }

            return { success: false, message };
        }

        const contentType = response.headers.get("content-type");

        if (contentType && contentType.includes("application/json")) {
            const data = await response.json();
            return { success: true, data };
        }

        const text = await response.text();
        return { success: true, message: text };

    } catch (error) {
        console.error("API Error:", error);
        return { success: false, message: error.message || "Unexpected error" };
    }
}

async function fetchCurrentUser() {
    const result = await apiFetch(`${AUTH_API_URL}/me`);

    if (!result.success) {
        console.error(result.message);
        return;
    }

    const user = result.data;

    const fullName =
        user.fullName ||
        user.name ||
        `${user.userName ?? ""} ${user.userSurname ?? ""}`.trim() ||
        "Admin";

    const email = user.email || user.userEmail || "-";
    const initials = getInitials(fullName);

    document.getElementById("topUserName").textContent = fullName;
    document.getElementById("topUserAvatar").textContent = initials;

    document.getElementById("modalUserName").textContent = fullName;
    document.getElementById("modalUserEmail").textContent = email;
    document.getElementById("modalUserAvatar").textContent = initials;
}

function getInitials(name) {
    return String(name || "A")
        .trim()
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map(x => x[0].toUpperCase())
        .join("") || "A";
}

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

async function changePassword() {

    const currentPassword = document.getElementById("currentPassword").value.trim();
    const newPassword = document.getElementById("newPassword").value.trim();
    const confirmPassword = document.getElementById("confirmPassword").value.trim();

    console.log("CURRENT:", currentPassword);
    console.log("NEW:", newPassword);
    console.log("CONFIRM:", confirmPassword);

    if (!currentPassword || !newPassword || !confirmPassword) {
        notify("Please fill all password fields.", "warning");
        return;
    }

    if (newPassword !== confirmPassword) {
        notify("New password and confirm password do not match.", "warning");
        return;
    }

    const result = await apiFetch(`${AUTH_API_URL}/change-password`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            currentPassword: currentPassword,
            newPassword: newPassword,
            confirmNewPassword: confirmPassword
        })
    });

    console.log("CHANGE PASSWORD RESULT:", result);

    if (!result.success) {
        console.error(result.message);

        notify(result.message || "Password could not be changed.", "error");
        return;
    }

    notify("Password updated successfully.", "success");

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("confirmPassword").value = "";

    validatePasswordRules();

    document.getElementById("accountSettingsModal").style.display = "none";
}

function normalizePagedResult(responseData) {
    if (!responseData) {
        return {
            items: [],
            totalPages: 1,
            pageNumber: 1,
            totalCount: 0
        };
    }

    if (Array.isArray(responseData)) {
        return {
            items: responseData,
            totalPages: 1,
            pageNumber: 1,
            totalCount: responseData.length
        };
    }

    const items =
        responseData.items ||
        responseData.data ||
        responseData.values ||
        responseData.records ||
        responseData.results ||
        [];

    const totalCount =
        responseData.totalCount ??
        responseData.count ??
        responseData.totalRecords ??
        responseData.totalItems ??
        items.length ??
        0;

    const totalPages =
        responseData.totalPages ||
        responseData.totalPage ||
        responseData.pages ||
        responseData.totalPageCount ||
        Math.ceil(Number(totalCount) / pageSize) ||
        1;

    const pageNumber =
        responseData.pageNumber ||
        responseData.currentPage ||
        responseData.page ||
        1;

    return {
        items,
        totalPages: Math.max(1, Number(totalPages) || 1),
        pageNumber: Math.max(1, Number(pageNumber) || 1),
        totalCount: Number(totalCount) || 0
    };
}

async function fetchAdminDashboard() {
    const result = await apiFetch(`${API_BASE_URL}/dashboard`);

    if (!result.success) {
        console.error(result.message);
        return;
    }

    const data = result.data;

    document.getElementById("totalUsers").textContent = data.totalUsers ?? 0;
    document.getElementById("totalInstitutions").textContent = data.totalInstitutions ?? 0;
}

async function loadFilters() {
    await loadRoles();
    await loadInstitutionSelects();
}

async function loadRoles() {
    const result = await apiFetch(`${API_BASE_URL}/roles`);

    const roleSelect = document.getElementById("filterRole");
    if (!roleSelect) return;

    roleSelect.innerHTML = `<option value="">All Roles</option>`;

    if (!result.success) return;

    const roles = Array.isArray(result.data) ? result.data : [];

    roles.forEach(role => {
        const id = role.roleId ?? role.id ?? role.value;
        const name = role.roleName ?? role.name ?? role.text;

        roleSelect.innerHTML += `<option value="${id}">${name}</option>`;
    });
}

async function loadInstitutionSelects() {
    const result = await apiFetch(`${API_BASE_URL}/institutions/select`);

    if (!result.success) return;

    const institutions = Array.isArray(result.data) ? result.data : [];

    const selects = [
        document.getElementById("filterInst"),
        document.getElementById("adminFilterInst"),
        document.getElementById("targetInstName")
    ];

    selects.forEach(select => {
        if (!select) return;

        const firstOptionText = select.id === "targetInstName" ? "Select Institution" : "All Institutions";
        select.innerHTML = `<option value="">${firstOptionText}</option>`;

        institutions.forEach(inst => {
            const id = inst.institutionId ?? inst.id ?? inst.value;
            const name = inst.institutionName ?? inst.name ?? inst.text;

            select.innerHTML += `<option value="${id}" data-name="${name}">${name}</option>`;
        });
    });
}

async function fetchUsers() {
    const roleId = document.getElementById("filterRole")?.value || "";
    const institutionId = document.getElementById("filterInst")?.value || "";
    const search = document.getElementById("userSearch")?.value || "";

    usersPage = Math.max(1, Math.min(usersPage, usersTotalPages || 1));

    let url = `${API_BASE_URL}/users?pageNumber=${usersPage}&pageSize=${pageSize}&search=${encodeURIComponent(search)}`;

    if (roleId) url += `&roleId=${roleId}`;
    if (institutionId) url += `&institutionId=${institutionId}`;

    const result = await apiFetch(url);

    if (!result.success) {
        console.error(result.message);
        renderUsersTable([]);
        usersTotalPages = 1;
        usersPage = 1;
        updatePageInfo("userPageInfo", usersPage, usersTotalPages);
        updateTotalInfo("userTotalInfo", 0);
        updatePaginationButtons("userPrevBtn", "userNextBtn", usersPage, usersTotalPages);
        return;
    }

    const paged = normalizePagedResult(result.data);

    usersTotalPages = paged.totalPages;
    usersPage = Math.min(usersPage, usersTotalPages);

    renderUsersTable(paged.items);
    updatePageInfo("userPageInfo", usersPage, usersTotalPages);
    updateTotalInfo("userTotalInfo", paged.totalCount);
    updatePaginationButtons("userPrevBtn", "userNextBtn", usersPage, usersTotalPages);
}

async function fetchInstitutions() {
    const search = document.getElementById("institutionSearch")?.value || "";

    institutionsPage = Math.max(1, Math.min(institutionsPage, institutionsTotalPages || 1));

    const url = `${API_BASE_URL}/institutions?pageNumber=${institutionsPage}&pageSize=${pageSize}&search=${encodeURIComponent(search)}`;

    const result = await apiFetch(url);

    if (!result.success) {
        console.error(result.message);
        renderInstitutionsTable([]);
        institutionsTotalPages = 1;
        institutionsPage = 1;
        updatePageInfo("instPageInfo", institutionsPage, institutionsTotalPages);
        updateTotalInfo("instTotalInfo", 0);
        updatePaginationButtons("instPrevBtn", "instNextBtn", institutionsPage, institutionsTotalPages);
        return;
    }

    const paged = normalizePagedResult(result.data);

    institutionsTotalPages = paged.totalPages;
    institutionsPage = Math.min(institutionsPage, institutionsTotalPages);

    renderInstitutionsTable(paged.items);
    updatePageInfo("instPageInfo", institutionsPage, institutionsTotalPages);
    updateTotalInfo("instTotalInfo", paged.totalCount);
    updatePaginationButtons("instPrevBtn", "instNextBtn", institutionsPage, institutionsTotalPages);
}

async function fetchInstitutionAdmins() {
    const search = document.getElementById("adminSearch")?.value || "";
    const institutionId = document.getElementById("adminFilterInst")?.value || "";

    adminsPage = Math.max(1, Math.min(adminsPage, adminsTotalPages || 1));

    let url = `${API_BASE_URL}/institution-admins?pageNumber=${adminsPage}&pageSize=${pageSize}&search=${encodeURIComponent(search)}`;

    if (institutionId) {
        url += `&institutionId=${institutionId}`;
    }

    const result = await apiFetch(url);

    if (!result.success) {
        console.error(result.message);
        renderAdminsTable([]);
        adminsTotalPages = 1;
        adminsPage = 1;
        updatePageInfo("adminPageInfo", adminsPage, adminsTotalPages);
        updateTotalInfo("adminTotalInfo", 0);
        updatePaginationButtons("adminPrevBtn", "adminNextBtn", adminsPage, adminsTotalPages);
        return;
    }

    const paged = normalizePagedResult(result.data);

    adminsTotalPages = paged.totalPages;
    adminsPage = Math.min(adminsPage, adminsTotalPages);

    renderAdminsTable(paged.items);
    updatePageInfo("adminPageInfo", adminsPage, adminsTotalPages);
    updateTotalInfo("adminTotalInfo", paged.totalCount);
    updatePaginationButtons("adminPrevBtn", "adminNextBtn", adminsPage, adminsTotalPages);
}

function renderUsersTable(users) {
    const tbody = document.querySelector("#userTable tbody");
    if (!tbody) return;

    if (!users || users.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5">No users found.</td></tr>`;
        return;
    }

    tbody.innerHTML = users.map(u => {
        const userId = u.userId ?? u.id;
        const fullName = u.fullName ?? u.name ?? `${u.userName ?? ""} ${u.userSurname ?? ""}`.trim();
        const email = u.email ?? u.userEmail ?? "-";
        const institutionName = u.institutionName ?? u.instutionName ?? "Global";
        const roleId = u.roleId;
        const roleName = u.roleName ?? getRoleLabel(roleId);

        return `
            <tr>
                <td>${fullName || "-"}</td>
                <td>${email}</td>
                <td>${institutionName}</td>
                <td>${roleName}</td>
                <td>
                    ${roleId === 2
                        ? `<button onclick="deleteInstitutionAdmin('${userId}')" class="draft-btn" style="color:red;">Delete</button>`
                        : `<button class="draft-btn" style="color:#999;" disabled>-</button>`
                    }
                </td>
            </tr>
        `;
    }).join("");
}

function renderAdminsTable(admins) {
    const tbody = document.querySelector("#adminTable tbody");
    if (!tbody) return;

    if (!admins || admins.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4">No institution admins found.</td></tr>`;
        return;
    }

    tbody.innerHTML = admins.map(admin => {
        const userId = admin.userId ?? admin.id;
        const fullName = admin.fullName ?? admin.name ?? `${admin.userName ?? ""} ${admin.userSurname ?? ""}`.trim();
        const email = admin.email ?? admin.userEmail ?? "-";
        const institutionName = admin.institutionName ?? admin.instutionName ?? "-";

        return `
            <tr>
                <td>${fullName || "-"}</td>
                <td>${email}</td>
                <td>${institutionName}</td>
                <td>
                    <button class="draft-btn" style="color:red;" onclick="deleteInstitutionAdmin('${userId}')">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

function renderInstitutionsTable(institutions) {
    const tbody = document.querySelector("#instTable tbody");
    if (!tbody) return;

    if (!institutions || institutions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3">No institutions found.</td></tr>`;
        return;
    }

    tbody.innerHTML = institutions.map(i => {
        const id = i.institutionId ?? i.id;
        const name = i.institutionName ?? i.name ?? "-";
        const createdDate = i.createdDate ?? i.createdAt ?? i.creationDate;

        return `
            <tr>
                <td>${name}</td>
                <td>${createdDate ? new Date(createdDate).toLocaleDateString() : "-"}</td>
                <td>
                    <button class="draft-btn" onclick="openUpdateModal('${id}', '${escapeSingleQuote(name)}')">Update</button>
                    <button class="draft-btn" style="color:red;" onclick="deleteInstitution('${id}')">Delete</button>
                </td>
            </tr>
        `;
    }).join("");
}

async function createInstitution() {
    const name = document.getElementById("newInstName")?.value.trim();

    if (!name) {
        notify("Institution name is required.", "warning");
        return;
    }

    const result = await apiFetch(`${API_BASE_URL}/institutions`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            institutionName: name,
            name: name
        })
    });

    if (!result.success) {
        notify(result.message || "Institution could not be created.", "error");
        return;
    }

    notify("Institution created successfully.", "success");

    closeModal("addInstModal");
    document.getElementById("newInstName").value = "";

    institutionsPage = 1;

    await fetchAdminDashboard();
    await loadInstitutionSelects();
    await fetchInstitutions();
}

function openUpdateModal(id, name) {
    document.getElementById("updateInstId").value = id;
    document.getElementById("updateInstName").value = name;
    openModal("updateInstModal");
}

async function updateInstitution() {
    const id = document.getElementById("updateInstId")?.value;
    const name = document.getElementById("updateInstName")?.value.trim();

    if (!id || !name) {
        notify("Institution name is required.", "warning");
        return;
    }

    const result = await apiFetch(`${API_BASE_URL}/institutions/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            institutionName: name,
            name: name
        })
    });

    if (!result.success) {
        notify(result.message || "Institution could not be updated.", "error");
        return;
    }

    notify("Institution updated successfully.", "success");

    closeModal("updateInstModal");

    await loadInstitutionSelects();
    await fetchInstitutions();
    await fetchUsers();
    await fetchInstitutionAdmins();
}

async function deleteInstitution(id) {
    const isConfirmed = await showConfirm(
    "Are you sure you want to delete this institution?"
    );

    if (!isConfirmed) {
      return;
    }

    const result = await apiFetch(`${API_BASE_URL}/institutions/${id}`, {
        method: "DELETE"
    });

    if (!result.success) {
        notify(result.message || "Institution could not be deleted.", "error");
        return;
    }

    notify("Institution deleted successfully.", "success");

    institutionsPage = 1;
    usersPage = 1;
    adminsPage = 1;

    await fetchAdminDashboard();
    await loadInstitutionSelects();
    await fetchInstitutions();
    await fetchUsers();
    await fetchInstitutionAdmins();
}

async function deleteInstitutionAdmin(userId) {
    if (!userId) return;

    const isConfirmed = await showConfirm(
       "Delete this institution admin?"
    );

    if (!isConfirmed) {
        return;
    }

    const result = await apiFetch(`${API_BASE_URL}/institution-admins/${userId}`, {
        method: "DELETE"
    });

    if (!result.success) {
        notify(result.message || "Institution admin could not be deleted.", "error");
        return;
    }

    notify("Institution admin deleted successfully.", "success");

    adminsPage = 1;
    usersPage = 1;

    await fetchAdminDashboard();
    await fetchInstitutionAdmins();
    await fetchUsers();
}

async function inviteNewAdmin() {
    const fullName = document.getElementById("adminName")?.value.trim();
    const email = document.getElementById("adminEmail")?.value.trim();
    const institutionSelect = document.getElementById("targetInstName");
    const institutionId = institutionSelect?.value;

    if (!fullName || !email || !institutionId) {
        notify("Full name, email and institution are required.", "warning");
        return;
    }

    const nameParts = fullName.split(/\s+/);
    const name = nameParts[0];
    const surname = nameParts.slice(1).join(" ");

    if (!surname) {
        notify("Please enter both name and surname.", "warning");
        return;
    }

    const result = await apiFetch(`${API_BASE_URL}/institution-admins/invite`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            name: name,
            surname: surname,
            email: email,
            institutionId: Number(institutionId)
        })
    });

    if (!result.success) {
        notify(result.message || "Invitation could not be sent.", "error");
        return;
    }

    notify("Invitation sent successfully.", "success");

    closeModal("inviteAdminModal");

    document.getElementById("adminName").value = "";
    document.getElementById("adminEmail").value = "";
    document.getElementById("targetInstName").value = "";

    adminsPage = 1;
    usersPage = 1;

    await fetchInstitutionAdmins();
    await fetchUsers();
}

async function exportToExcel(type) {
    let endpoint = "";
    let search = "";
    let pageNumber = 1;

    if (type === "institutions") {
        endpoint = "export/institutions";
        search = document.getElementById("institutionSearch")?.value || "";
        pageNumber = institutionsPage;
    } else if (type === "institution-admins") {
        endpoint = "export/institution-admins";
        search = document.getElementById("adminSearch")?.value || "";
        pageNumber = adminsPage;
    } else {
        endpoint = "export/users";
        search = document.getElementById("userSearch")?.value || "";
        pageNumber = usersPage;
    }

    let url = `${API_BASE_URL}/${endpoint}?search=${encodeURIComponent(search)}&pageNumber=${pageNumber}&pageSize=${pageSize}`;

    if (type === "users") {
        const roleId = document.getElementById("filterRole")?.value || "";
        const institutionId = document.getElementById("filterInst")?.value || "";

        if (roleId) url += `&roleId=${roleId}`;
        if (institutionId) url += `&institutionId=${institutionId}`;
    }

    if (type === "institution-admins") {
        const institutionId = document.getElementById("adminFilterInst")?.value || "";
        if (institutionId) url += `&institutionId=${institutionId}`;
    }

    try {
        const response = await fetch(url, {
            headers: {
                "Authorization": `Bearer ${globalToken}`
            }
        });

        if (!response.ok) {
            notify("Export failed.", "error");
            return;
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = `${type}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();

        window.URL.revokeObjectURL(downloadUrl);

        notify("Export downloaded successfully.", "success");

    } catch (err) {
        console.error(err);
        notify("Export failed.", "error");
    }
}

function showSection(sectionName) {
    currentSection = sectionName;

    document.querySelectorAll(".admin-section").forEach(sec => {
        sec.style.display = "none";
    });

    const selectedSection = document.getElementById(`section-${sectionName}`);
    if (selectedSection) {
        selectedSection.style.display = "block";
    }

    document.querySelectorAll(".menu-item").forEach(item => {
        item.classList.remove("active");
    });

    const menuItems = document.querySelectorAll(".menu-item");

    if (sectionName === "dashboard") menuItems[0]?.classList.add("active");
    if (sectionName === "institutions") menuItems[1]?.classList.add("active");
    if (sectionName === "admins") menuItems[2]?.classList.add("active");
    if (sectionName === "users") menuItems[3]?.classList.add("active");

    if (sectionName === "dashboard") fetchAdminDashboard();
    if (sectionName === "institutions") fetchInstitutions();
    if (sectionName === "admins") fetchInstitutionAdmins();
    if (sectionName === "users") fetchUsers();
}

function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = "flex";
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = "none";
}

function updatePageInfo(elementId, current, total) {
    const totalPages = Math.max(1, Number(total) || 1);
    const safeCurrent = Math.min(Math.max(1, Number(current) || 1), totalPages);

    const el = document.getElementById(elementId);
    if (el) {
        el.textContent = `Page ${safeCurrent} of ${totalPages}`;
    }

    return safeCurrent;
}

function updateTotalInfo(elementId, totalCount) {
    const el = document.getElementById(elementId);
    if (el) {
        el.textContent = `Total: ${Number(totalCount) || 0} records`;
    }
}

function updatePaginationButtons(prevBtnId, nextBtnId, current, total) {
    const prevBtn = document.getElementById(prevBtnId);
    const nextBtn = document.getElementById(nextBtnId);

    const totalPages = Math.max(1, Number(total) || 1);
    const safeCurrent = Math.min(Math.max(1, Number(current) || 1), totalPages);

    if (prevBtn) {
        prevBtn.disabled = safeCurrent <= 1;
        prevBtn.style.opacity = prevBtn.disabled ? "0.5" : "1";
        prevBtn.style.cursor = prevBtn.disabled ? "not-allowed" : "pointer";
    }

    if (nextBtn) {
        nextBtn.disabled = safeCurrent >= totalPages;
        nextBtn.style.opacity = nextBtn.disabled ? "0.5" : "1";
        nextBtn.style.cursor = nextBtn.disabled ? "not-allowed" : "pointer";
    }
}

function getRoleLabel(id) {
    const roles = {
        1: "Admin",
        2: "Inst. Admin",
        3: "Teacher",
        4: "Student"
    };

    return roles[id] || "User";
}

function escapeSingleQuote(text) {
    return String(text || "").replace(/'/g, "\\'");
}

function debounce(fn, delay) {
    let timeout;

    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn.apply(this, args), delay);
    };
}