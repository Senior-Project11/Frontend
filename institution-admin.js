document.addEventListener("DOMContentLoaded", () => {

    const BASE_URL = 'https://localhost:7007/api/institution-admin';
    const AUTH_URL = 'https://localhost:7007/api/UserAuth';

    let appState = {
        currentView: localStorage.getItem("institution_view") || 'faculty',
        faculty: [],
        students: [],
        classes: []
    };

    const tableBody = document.getElementById('mainTableBody');
    const tableHeader = document.getElementById('tableHeader');
    const tableTitle = document.getElementById('tableTitle');
    const exportExcelBtn = document.getElementById('exportExcelBtn');
    const searchInput = document.getElementById('mainSearch');

    const countFacultyUI = document.querySelector('#showFaculty .stat-number');
    const countStudentsUI = document.querySelector('#showStudents .stat-number');
    const countClassesUI = document.querySelector('#showClasses .stat-number');

    // 🔥 MODAL + TOAST
    const modal = document.getElementById("confirmModal");
    const confirmBtn = document.getElementById("confirmDelete");
    const cancelBtn = document.getElementById("cancelDelete");
    const toast = document.getElementById("toast");

    let deleteId = null;

    function showToast(message) {
        toast.innerText = message;
        toast.classList.add("show");

        setTimeout(() => {
            toast.classList.remove("show");
        }, 2500);
    }

    function openModal(id) {
        deleteId = id;
        modal.classList.add("active");
    }

    function closeModal() {
        deleteId = null;
        modal.classList.remove("active");
    }

    cancelBtn.onclick = closeModal;

    modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
    });

    // =========================
    // 🔐 TOKEN
    // =========================
    function getToken() {
        const token = localStorage.getItem('token');

        if (!token) {
            window.location.href = "log.html";
            return null;
        }

        return token;
    }

    // =========================
    // 🌐 API FETCH
    // =========================
    async function apiFetch(endpoint, method = 'GET', body = null) {
        const token = getToken();
        if (!token) return null;

        const options = {
            method,
            headers: {
                'Authorization': `Bearer ${token}`
            }
        };

        if (body) {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, options);

            if (response.status === 401) {
                localStorage.clear();
                window.location.href = "log.html";
                return null;
            }

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const contentType = response.headers.get("content-type");

            if (contentType && contentType.includes("application/json")) {
                return await response.json();
            }

            return true;

        } catch (error) {
            console.error("API ERROR:", error);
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
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) {
            console.error("ME endpoint failed");
            return;
        }

        const data = await response.json();

        // 👇 sağ üst UI'a bas
        const institutionUI = document.getElementById("institutionName");

        if (institutionUI) {
            institutionUI.innerText = data.institutionName || "Unknown Institution";
        }

    } catch (err) {
        console.error("ME ERROR:", err);
    }
}

    // =========================
    // 🔑 ID RESOLVER
    // =========================
    function getId(item) {
        return item.id ?? item.studentId ?? item.teacherId ?? item.userId;
    }

    // =========================
    // 🎯 ACTIVE TAB
    // =========================
    function setActive(id) {
        document.querySelectorAll('.clickable-card')
            .forEach(c => c.classList.remove('active-card'));

        document.getElementById(id)?.classList.add('active-card');
    }

    function syncActiveUI() {
        if (appState.currentView === 'faculty') setActive('showFaculty');
        if (appState.currentView === 'students') setActive('showStudents');
        if (appState.currentView === 'classes') setActive('showClasses');
    }

    // =========================
    // 🚀 INIT
    // =========================
    async function initApp() {

        syncActiveUI();
        await loadMe();

        const facultyCount = await apiFetch('/teachers/count');
        const studentsCount = await apiFetch('/students/count');
        const classesCount = await apiFetch('/classes/count');
      

        countFacultyUI.innerText = facultyCount ?? 0;
        countStudentsUI.innerText = studentsCount ?? 0;
        countClassesUI.innerText = classesCount ?? 0;

        await loadData(appState.currentView);
    }

    // =========================
    // 📊 LOAD DATA
    // =========================
    async function loadData(viewType) {

        appState.currentView = viewType;
        localStorage.setItem("institution_view", viewType);

        searchInput.value = '';

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-4">
                    <div class="spinner-border text-primary"></div>
                </td>
            </tr>`;

        if (viewType === 'faculty') {
            appState.faculty = await apiFetch('/teachers') || [];
        }

        if (viewType === 'students') {
            appState.students = await apiFetch('/students') || [];
        }

        if (viewType === 'classes') {
            appState.classes = await apiFetch('/classes') || [];
        }

        renderTable();
    }

    // =========================
    // 🧠 HEADER
    // =========================
    function updateHeaders() {

        if (appState.currentView === 'faculty') {
            tableHeader.innerHTML = `
                <tr>
                    <th>Teacher</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th class="text-end">Actions</th>
                </tr>`;
            tableTitle.innerText = "Active Teachers";
        }

        if (appState.currentView === 'students') {
            tableHeader.innerHTML = `
                <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Class</th>
                    <th class="text-end">Actions</th>
                </tr>`;
            tableTitle.innerText = "Active Students";
        }

        if (appState.currentView === 'classes') {
            tableHeader.innerHTML = `
                <tr>
                    <th>Class</th>
                    <th>Teacher</th>
                    <th>Student Count</th>
                </tr>`;
            tableTitle.innerText = "Active Classes";
        }
    }

    // =========================
    // 🧾 TABLE
    // =========================
    function renderTable(searchTerm = "") {

        updateHeaders();

        let list = appState[appState.currentView] || [];

        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();

            list = list.filter(item => {

    const term = searchTerm.toLowerCase();

    let searchableText = "";

    if (appState.currentView === "faculty") {
        searchableText =
            (item.name ?? `${item.firstName ?? ""} ${item.lastName ?? ""}`)
                .toLowerCase();
    }

    if (appState.currentView === "students") {
        searchableText =
            (item.name ?? `${item.firstName ?? ""} ${item.lastName ?? ""}`)
                .toLowerCase() +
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
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4">No data</td></tr>`;
            return;
        }

        tableBody.innerHTML = list.map(item => {

            const id = getId(item);

            const name = item.name || `${item.firstName ?? ""} ${item.lastName ?? ""}`;
            const email = item.email || "-";
            const status = item.status || "Active";

            if (appState.currentView === 'faculty') {
                return `
                <tr>
                    <td><strong>${name}</strong></td>
                    <td>${email}</td>
                    <td>${status}</td>
                    <td class="text-end">
                        <button class="delete-btn icon-btn" data-id="${id}">
                            <i class="bi bi-trash3"></i>
                        </button>
                    </td>
                </tr>`;
            }

            if (appState.currentView === 'students') {
                return `
                <tr>
                    <td><strong>${name}</strong></td>
                    <td>${email}</td>
                    <td>${status}</td>
                    <td>${item.className || "-"}</td>
                    <td class="text-end">
                        <button class="delete-btn icon-btn" data-id="${id}">
                            <i class="bi bi-trash3"></i>
                        </button>
                    </td>
                </tr>`;
            }

            if (appState.currentView === 'classes') {
    return `
    <tr>
        <td><strong>${item.className ?? "-"}</strong></td>
        <td>${item.teacherName ?? "-"}</td>
        <td>${item.studentCount ?? "-"}</td>
    </tr>`;
}

        }).join('');
    }

    // =========================
    // 🗑 DELETE (MODAL VERSION)
    // =========================
    tableBody.addEventListener('click', (e) => {

        const btn = e.target.closest('.delete-btn');
        if (!btn) return;

        const id = btn.dataset.id;

        if (!id) {
            showToast("ID not found ❌");
            return;
        }

        openModal(id);
    });

    confirmBtn.onclick = async () => {

        if (!deleteId) return;

        const endpoint = appState.currentView === 'faculty'
            ? `/teachers/${deleteId}`
            : `/students/${deleteId}`;

        const ok = await apiFetch(endpoint, 'DELETE');

        if (ok) {
            appState[appState.currentView] =
                appState[appState.currentView].filter(x => getId(x) != deleteId);

            renderTable(searchInput.value);
            showToast("Deleted successfully ✅");
        } else {
            showToast("Delete failed ❌");
        }

        closeModal();
    };

    // =========================
    // 📥 EXPORT
    // =========================
    exportExcelBtn.addEventListener('click', async () => {

        const endpoint = appState.currentView === 'faculty'
             ? '/teachers/export'
        : appState.currentView === 'students'
        ? '/students/export-current'
        : '/classes/export';

        const token = getToken();
        if (!token) return;

        const res = await fetch(`${BASE_URL}${endpoint}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'export.xlsx';
        a.click();
    });

    // =========================
    // 🔍 SEARCH
    // =========================
    searchInput.addEventListener('input', e => {
        renderTable(e.target.value);
    });

    // =========================
    // 🔘 NAV
    // =========================
    document.getElementById('showFaculty').onclick = () => {
        setActive('showFaculty');
        loadData('faculty');
    };

    document.getElementById('showStudents').onclick = () => {
        setActive('showStudents');
        loadData('students');
    };

    document.getElementById('showClasses').onclick = () => {
        setActive('showClasses');
        loadData('classes');
    };

    // =========================
    // 🚪 LOGOUT
    // =========================
    document.getElementById('logoutBtn').onclick = () => {
        localStorage.clear();
        window.location.href = 'log.html';
    };

    // =========================
// ➕ ADD TEACHER (FIXED)
// =========================
const addTeacherForm = document.getElementById("addTeacherForm");

if (addTeacherForm) {
    addTeacherForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const firstName = document.getElementById("tFirstName").value.trim();
        const lastName = document.getElementById("tLastName").value.trim();
        const email = document.getElementById("tEmail").value.trim();

        if (!firstName || !lastName || !email) {
            showToast("Please fill all fields ❌");
            return;
        }

        const token = getToken();
        if (!token) return;

        const body = {
            email: email,
            name: firstName,
            surname: lastName,
            institutionId: 0 // backend'e göre değiştirilebilir
        };

        try {
            const response = await fetch(`${AUTH_URL}/invite`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            });

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            showToast("Invite sent successfully ✅");

            addTeacherForm.reset();

            // modal kapat (BOOTSTRAP DOĞRU KAPATMA)
            const modalEl = document.getElementById("addTeacherModal");
            const modalInstance = bootstrap.Modal.getInstance(modalEl);
            modalInstance.hide();

            // listeyi yenile
            if (appState.currentView === 'faculty') {
                loadData('faculty');
            }

        } catch (err) {
            console.error(err);
            showToast("Failed to send invite ❌");
        }
    });
}

    initApp();
});