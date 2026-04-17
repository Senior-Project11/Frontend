const API_BASE_URL = "https://localhost:7007"; // Mirac'ın portu farklıysa burayı güncelle aşkım

document.addEventListener("DOMContentLoaded", function() {
    // Sayfa ilk açıldığında Dashboard verilerini çek
    fetchDashboardStats();
    setupModals();
});

// 1. DASHBOARD VERİLERİNİ ÇEKME (GET /api/admin/dashboard)
async function fetchDashboardStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/admin/dashboard`);
        const data = await response.json();
        
        // HTML'deki ID'lerle eşleştirme
        document.getElementById("totalInstitutions").textContent = data.totalInstitutions || 0;
        document.getElementById("totalUsers").textContent = data.totalUsers || 0;
    } catch (error) {
        console.error("Dashboard yüklenirken hata oluştu:", error);
    }
}

// 2. SEKMELER ARASI DİNAMİK GEÇİŞ (SPA MANTIĞI)
async function showSection(sectionId) {
    // Tüm bölümleri gizle
    document.querySelectorAll('.admin-section').forEach(section => {
        section.style.display = 'none';
    });
    // Menüdeki aktifliği temizle
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });

    // Seçilen bölümü göster ve menüyü boya
    document.getElementById('section-' + sectionId).style.display = 'block';
    if (event) event.currentTarget.classList.add('active');

    // Verileri tazelemek için ilgili fonksiyonu çağır
    if (sectionId === 'institutions') fetchInstitutions();
    if (sectionId === 'users') fetchAllUsers();
    if (sectionId === 'admins') fetchInstitutionAdmins();
}

// 3. KURUMLARI LİSTELEME (GET /api/admin/institutions)
async function fetchInstitutions() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/admin/institutions`);
        const institutions = await response.json();
        const tbody = document.getElementById("instBody");
        tbody.innerHTML = "";

        institutions.forEach(inst => {
            tbody.innerHTML += `
                <tr>
                    <td><strong>${inst.name}</strong></td>
                    <td>${new Date(inst.createdDate).toLocaleDateString()}</td>
                    <td>
                        <button class="draft-btn" style="color:blue;" onclick="updateInst('${inst.id}')">Update</button>
                        <button class="draft-btn" style="color:red;" onclick="deleteInstitution('${inst.id}')">Delete</button>
                    </td>
                </tr>`;
        });
    } catch (error) {
        console.error("Kurumlar çekilemedi:", error);
    }
}

// 4. TÜM KULLANICILARI LİSTELEME (GET /api/admin/users)
async function fetchAllUsers() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/admin/users`);
        const users = await response.json();
        const tbody = document.getElementById("userBody");
        tbody.innerHTML = "";

        users.forEach(user => {
            tbody.innerHTML += `
                <tr>
                    <td>${user.fullName}</td>
                    <td>${user.email}</td>
                    <td>${user.institutionName || 'N/A'}</td>
                    <td><span class="plan-premium" style="background:#eef2f3; color:#1A1F51;">${user.role}</span></td>
                    <td><button class="draft-btn" style="color:red;" onclick="deleteUser('${user.id}')">Delete</button></td>
                </tr>`;
        });
    } catch (error) {
        console.error("Kullanıcılar çekilemedi:", error);
    }
}

// 5. KURUM ADMİNLERİNİ LİSTELEME (GET /api/admin/institution-admins)
async function fetchInstitutionAdmins() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/admin/institution-admins`);
        const admins = await response.json();
        const tbody = document.getElementById("adminTable").querySelector("tbody");
        tbody.innerHTML = "";

        admins.forEach(admin => {
            tbody.innerHTML += `
                <tr>
                    <td>${admin.fullName}</td>
                    <td>${admin.email}</td>
                    <td>${admin.institutionName}</td>
                    <td><button class="draft-btn" style="color:red;" onclick="deleteInstAdmin('${admin.id}')">Delete</button></td>
                </tr>`;
        });
    } catch (error) {
        console.error("Adminler çekilemedi:", error);
    }
}

// 6. EXCEL EXPORT (Görseldeki GET /api/admin/export/... endpointleri)
function exportToExcel(type) {
    let endpoint = "";
    // Eğer fonksiyona 'instTable' gelirse kurumları, gelmezse adminleri indirir
    if (type === 'instTable') {
        endpoint = "/api/admin/export/institutions";
    } else {
        endpoint = "/api/admin/export/institution-admins";
    }
    
    // Backend direkt dosya döndürdüğü için pencereyi oraya yönlendiriyoruz
    window.location.href = API_BASE_URL + endpoint;
}

// 7. TABLO FİLTRELEME (DİNAMİK ARAMA)
function filterTable(input, tableId) {
    let filter = input.value.toUpperCase();
    let rows = document.getElementById(tableId).getElementsByTagName("tr");
    for (let i = 1; i < rows.length; i++) {
        let text = rows[i].textContent || rows[i].innerText;
        rows[i].style.display = text.toUpperCase().indexOf(filter) > -1 ? "" : "none";
    }
}

// 8. MODAL KONTROLLERİ
function setupModals() {
    const instModal = document.getElementById("addInstModal");
    const openBtn = document.getElementById("openAddInstModal");
    const closeBtns = document.querySelectorAll(".cancel-btn");

    openBtn?.addEventListener("click", () => instModal.style.display = "flex");
    
    closeBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            instModal.style.display = "none";
            // Varsa diğer modalları da buradan kapatabiliriz
        });
    });

    // Dışarı tıklayınca kapatma
    window.onclick = function(event) {
        if (event.target == instModal) instModal.style.display = "none";
    }
}