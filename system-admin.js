// =========================
// GLOBALS & SETTINGS
// =========================
const API_BASE_URL = "https://localhost:7007/api/admin";
const AUTH_API_URL = "https://localhost:7007/api/auth"; // Davet işlemi için tavsiye edilen endpoint 
let globalToken = localStorage.getItem("token");

// Paging Ayarları (Performans için zorunlu) 
let currentPage = 1;
const pageSize = 10;

document.addEventListener("DOMContentLoaded", function () {
    if (!globalToken) {
        window.location.href = "login.html";
        return;
    }
    // İlk açılış verileri
    fetchAdminDashboard();
    fetchInstitutions();
    fetchUsers();
});

// =========================
// 1. DASHBOARD STATLARI [cite: 1]
// =========================
async function fetchAdminDashboard() {
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard`, {
            headers: { "Authorization": `Bearer ${globalToken}` }
        });
        const data = await response.json();
        // HTML ID'lerinle eşleşen kısımlar
        if(document.getElementById("totalUsers")) document.getElementById("totalUsers").textContent = data.totalUsers;
        if(document.getElementById("totalInstitutions")) document.getElementById("totalInstitutions").textContent = data.totalInstitutions;
    } catch (err) { console.error("Dashboard error:", err); }
}

// =========================
// 2. KULLANICI YÖNETİMİ (Dinamik Filtreleme & Paging) [cite: 2, 3, 4]
// =========================
async function fetchUsers(roleId = "", institutionId = "", search = "") {
    try {
        // Parametreler: roleId (1:Admin, 2:InstAdmin, 3:Teacher, 4:Student) [cite: 2]
        let url = `${API_BASE_URL}/users?pageNumber=${currentPage}&pageSize=${pageSize}&search=${search}`;
        if (roleId) url += `&roleId=${roleId}`;
        if (institutionId) url += `&institutionId=${institutionId}`;

        const response = await fetch(url, { headers: { "Authorization": `Bearer ${globalToken}` } });
        const data = await response.json();
        renderUsersTable(data);
    } catch (err) { console.error("User fetch error:", err); }
}

// =========================
// 3. KURUM YÖNETİMİ (Ekle, Sil, Listele) [cite: 7, 8]
// =========================
async function fetchInstitutions(search = "") {
    try {
        const url = `${API_BASE_URL}/institutions?pageNumber=${currentPage}&pageSize=${pageSize}&search=${search}`;
        const response = await fetch(url, { headers: { "Authorization": `Bearer ${globalToken}` } });
        const data = await response.json();
        renderInstitutionsTable(data);
    } catch (err) { console.error(err); }
}

async function deleteInstitution(id) {
    if (!confirm("Are you sure you want to delete this institution?")) return;
    try {
        await fetch(`${API_BASE_URL}/institutions/${id}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${globalToken}` }
        });
        fetchInstitutions(); // Listeyi tazele [cite: 8]
    } catch (err) { console.error(err); }
}

// =========================
// 4. DAVET ETME (Auth Endpoint Tavsiyesiyle) [cite: 5, 6]
// =========================
async function inviteNewAdmin() {
    const payload = {
        email: document.getElementById("adminEmail").value,
        fullName: document.getElementById("adminName").value,
        institutionName: document.getElementById("targetInstName")?.value, // Admin ise zorunlu 
        roleId: 2 // Kurum Admini daveti [cite: 4]
    };

    try {
        const response = await fetch(`${AUTH_API_URL}/invite`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${globalToken}`, "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        if (response.ok) alert("Invitation sent!");
    } catch (err) { console.error(err); }
}

// =========================
// 5. EXCEL EXPORT (Paging & Search Destekli) 
// =========================
function exportToExcel(type) {
    const search = document.getElementById("globalSearch")?.value || "";
    const endpoint = type === 'institutions' ? 'export/institutions' : 'export/institution-admins';
    
    // Doğrudan indirme linki 
    window.location.href = `${API_BASE_URL}/${endpoint}?search=${search}&pageNumber=${currentPage}&pageSize=${pageSize}&token=${globalToken}`;
}

// =========================
// RENDER HELPERS
// =========================
function renderUsersTable(users) {
    const tbody = document.querySelector("#userTable tbody");
    if (!tbody) return;
    tbody.innerHTML = users.map(u => `
        <tr>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td>${u.institutionName || 'Global'}</td>
            <td>${getRoleLabel(u.roleId)}</td>
            <td><button onclick="deleteUser('${u.id}')" class="draft-btn" style="color:red;">Delete</button></td>
        </tr>
    `).join('');
}

function getRoleLabel(id) {
    const roles = { 1: "Admin", 2: "Inst. Admin", 3: "Teacher", 4: "Student" };
    return roles[id] || "User";
}

function renderInstitutionsTable(data) {
    const tbody = document.querySelector("#instTable tbody");
    if (!tbody) return;
    tbody.innerHTML = data.map(i => `
        <tr>
            <td>${i.name}</td>
            <td>${new Date(i.createdDate).toLocaleDateString()}</td>
            <td>
                <button class="draft-btn" onclick="openUpdateModal('${i.id}')">Update</button>
                <button class="draft-btn" style="color:red;" onclick="deleteInstitution('${i.id}')">Delete</button>
            </td>
        </tr>
    `).join('');
}