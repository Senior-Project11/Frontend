const API_BASE_URL = "https://localhost:7007/api/admin";
const AUTH_API_URL = "https://localhost:7007/api/UserAuth";
let globalToken = localStorage.getItem("token");

let usersPage = 1, institutionsPage = 1, adminsPage = 1;
let usersTotalPages = 1, institutionsTotalPages = 1, adminsTotalPages = 1;
const pageSize = 10;

document.addEventListener("DOMContentLoaded", async function () {
    if (!globalToken) { window.location.href = "login.html"; return; }
    await fetchAdminDashboard();
    await loadFilters();
    showSection('dashboard');
    setupEvents();
    fillAdminProfile();
});

function setupEvents() {
    document.getElementById("openAddInstModal")?.addEventListener("click", () => openModal("addInstModal"));
    document.getElementById("saveInstBtn")?.addEventListener("click", createInstitution);
    document.getElementById("openInviteAdminModal")?.addEventListener("click", () => openModal("inviteAdminModal"));
    document.getElementById("sendInviteAdminBtn")?.addEventListener("click", inviteNewAdmin);

    document.getElementById("userSearch")?.addEventListener("input", debounce(() => { usersPage = 1; fetchUsers(); }, 400));
    document.getElementById("institutionSearch")?.addEventListener("input", debounce(() => { institutionsPage = 1; fetchInstitutions(); }, 400));

    document.getElementById("userNextBtn")?.addEventListener("click", () => { if (usersPage < usersTotalPages) { usersPage++; fetchUsers(); } });
    document.getElementById("userPrevBtn")?.addEventListener("click", () => { if (usersPage > 1) { usersPage--; fetchUsers(); } });
}

function fillAdminProfile() {
    const circle = document.getElementById("adminProfileCircle");
    if (circle) circle.textContent = "SA";
}

async function fetchAdminDashboard() {
    const resp = await fetch(`${API_BASE_URL}/dashboard`, { headers: { "Authorization": `Bearer ${globalToken}` } });
    if (resp.ok) {
        const data = await resp.json();
        document.getElementById("totalUsers").textContent = data.totalUsers ?? 0;
        document.getElementById("totalInstitutions").textContent = data.totalInstitutions ?? 0;
    }
}

async function fetchUsers() {
    const roleId = document.getElementById("filterRole")?.value || "";
    const instId = document.getElementById("filterInst")?.value || "";
    const search = document.getElementById("userSearch")?.value || "";
    let url = `${API_BASE_URL}/users?pageNumber=${usersPage}&pageSize=${pageSize}&search=${encodeURIComponent(search)}`;
    if (roleId) url += `&roleId=${roleId}`;
    if (instId) url += `&institutionId=${instId}`;

    const resp = await fetch(url, { headers: { "Authorization": `Bearer ${globalToken}` } });
    if (resp.ok) {
        const data = await resp.json();
        renderUsersTable(data.items || []);
        usersTotalPages = data.totalPages || 1;
        updatePageInfo("userPageInfo", usersPage, usersTotalPages);
    }
}

async function inviteNewAdmin() {
    const payload = {
        fullName: document.getElementById("adminName").value,
        email: document.getElementById("adminEmail").value,
        institutionId: Number(document.getElementById("targetInstName").value),
        roleId: 2
    };
    const resp = await fetch(`${API_BASE_URL}/institution-admins/invite`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${globalToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    if (resp.ok) { alert("Invitation sent!"); closeModal("inviteAdminModal"); }
}

async function updateAdminPassword() {
    const pass = document.getElementById("adminNewPass").value;
    const resp = await fetch(`https://localhost:7007/api/auth/change-password`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${globalToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ password: pass })
    });
    if(resp.ok) { alert("Password updated!"); closeModal("changePasswordModal"); }
}

function showSection(name) {
    document.querySelectorAll(".admin-section").forEach(s => s.style.display = "none");
    document.getElementById(`section-${name}`).style.display = "block";
    document.getElementById("adminBreadcrumb").textContent = `Home / ${name.charAt(0).toUpperCase() + name.slice(1)}`;
    if(name === 'users') fetchUsers();
    if(name === 'institutions') fetchInstitutions();
}

function renderUsersTable(users) {
    const tbody = document.querySelector("#userTable tbody");
    tbody.innerHTML = users.map(u => `
        <tr>
            <td>${u.fullName || u.name}</td>
            <td>${u.email}</td>
            <td>${u.institutionName || 'Global'}</td>
            <td>${getRoleLabel(u.roleId)}</td>
            <td><button class="draft-btn" style="color:red;" onclick="deleteUser('${u.userId}')">Delete</button></td>
        </tr>
    `).join("");
}

function openModal(id) { document.getElementById(id).style.display = "flex"; }
function closeModal(id) { document.getElementById(id).style.display = "none"; }
function updatePageInfo(id, curr, total) { document.getElementById(id).textContent = `Page ${curr} of ${total}`; }
function getRoleLabel(id) { return {1:"Admin", 2:"Inst. Admin", 3:"Teacher", 4:"Student"}[id] || "User"; }
function debounce(fn, delay) { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); }; }