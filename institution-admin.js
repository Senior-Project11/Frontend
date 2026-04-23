document.addEventListener("DOMContentLoaded", () => {
    // --- API CONFIGURATION ---
    const BASE_URL = 'https://localhost:7007/api/institution-admin';
    
    // Uygulamanın anlık hafızası (State) - TEST İÇİN SAHTE VERİLERLE DOLDURULDU
    let appState = {
        currentView: 'faculty', 
        faculty: [
            { id: 1, name: "Ezgi Akpınar", email: "ezgi@aybu.edu.tr", status: "Active" },
            { id: 2, name: "Aliye Bulut", email: "aliye@aybu.edu.tr", status: "Pending" },
            { id: 3, name: "Emre Demir", email: "emre@aybu.edu.tr", status: "Active" },
            { id: 4, name: "Prof. Dr. Ahmet Yılmaz", email: "ayilmaz@aybu.edu.tr", status: "Active" },
            { id: 5, name: "Esra Kaya", email: "esra@aybu.edu.tr", status: "Inactive" }
        ],
        students: [
            { id: 101, name: "Miraç Berk", email: "mirac@stu.aybu.edu.tr", status: "Active", class: "MIS 402" },
            { id: 102, name: "Deniz Yılmaz", email: "deniz@stu.aybu.edu.tr", status: "Passive", class: "ENG 101" },
            { id: 103, name: "Ayşe Çelik", email: "ayse@stu.aybu.edu.tr", status: "Active", class: "MIS 402" },
            { id: 104, name: "Caner Şahin", email: "caner@stu.aybu.edu.tr", status: "Pending", class: "ADV 301" }
        ],
        classes: [
            { id: 501, name: "MIS 402 - Big Data", teacher: "Ezgi Akpınar", enrollment: 35, date: "2026-02-15" },
            { id: 502, name: "ENG 101 - Academic English", teacher: "Aliye Bulut", enrollment: 28, date: "2026-01-10" }
        ],
        counts: { faculty: 24, students: 1250, classes: 42 }
    };

    const tableBody = document.getElementById('mainTableBody');
    const tableHeader = document.getElementById('tableHeader');
    const tableTitle = document.getElementById('tableTitle');
    const exportExcelBtn = document.getElementById('exportExcelBtn');
    const searchInput = document.getElementById('mainSearch');

    const countFacultyUI = document.querySelector('#showFaculty .stat-number');
    const countStudentsUI = document.querySelector('#showStudents .stat-number');

    // --- API FETCH HELPER ---
    async function apiFetch(endpoint, method = 'GET', body = null) {
        const token = localStorage.getItem('token'); 
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        };
        if (body) options.body = JSON.stringify(body);

        try {
            const response = await fetch(encodeURI(`${BASE_URL}${endpoint}`), options);
            if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error("API Hatası:", error);
            return null; // Fallback için null dönüyoruz
        }
    }

    // --- BAŞLANGIÇ YÜKLEMELERİ ---
    async function initApp() {
        const facultyCount = await apiFetch('/teachers/count');
        const studentsCount = await apiFetch('/students/count');
        
        countFacultyUI.innerText = facultyCount !== null ? facultyCount : appState.counts.faculty;
        countStudentsUI.innerText = studentsCount !== null ? studentsCount : appState.counts.students;

        await loadData('faculty');
    }

    // --- VERİ ÇEKME VE SEKMELER ---
    async function loadData(viewType) {
        appState.currentView = viewType;
        searchInput.value = ''; 
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4"><div class="spinner-border text-primary"></div></td></tr>`;

        // API'den veri gelirse sahte verilerin üzerine yaz, gelmezse sahte verileri kullanmaya devam et
        if (viewType === 'faculty') {
            const data = await apiFetch('/teachers');
            if(data) appState.faculty = data;
        } else if (viewType === 'students') {
            const data = await apiFetch('/students');
            if(data) appState.students = data;
        } 

        renderTable();
    }

    // --- TABLO ÇİZİMİ VE FİLTRELEME ---
    function updateHeaders() {
        if (appState.currentView === 'faculty') {
            tableHeader.innerHTML = `<tr><th>Teacher</th><th>Contact Email</th><th>Status</th><th class="text-end">Actions</th></tr>`;
            tableTitle.innerText = "Faculty Members";
            exportExcelBtn.style.display = 'block'; 
        } else if (appState.currentView === 'students') {
            tableHeader.innerHTML = `<tr><th>Student Name</th><th>Student Email</th><th>Status</th><th>Enrolled Class</th><th class="text-end">Actions</th></tr>`;
            tableTitle.innerText = "Student Roster";
            exportExcelBtn.style.display = 'block'; 
        } else if (appState.currentView === 'classes') {
            tableHeader.innerHTML = `<tr><th>Class Name</th><th>Assigned Teacher</th><th>Enrollment</th><th>Created Date</th></tr>`;
            tableTitle.innerText = "Active Courses";
            exportExcelBtn.style.display = 'none'; 
        }
    }

    function renderTable(searchTerm = "") {
        updateHeaders();
        let list = appState[appState.currentView] || [];

        // CANLI ARAMA (FİLTRELEME) İŞLEMİ
        if (searchTerm.trim() !== "") {
            const term = searchTerm.toLowerCase();
            list = list.filter(item => {
                const itemName = (item.name || item.firstName + " " + item.lastName || "").toLowerCase();
                return itemName.includes(term);
            });
        }
        
        if (list.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-muted">No records found.</td></tr>`;
            return;
        }

        tableBody.innerHTML = list.map(item => {
            const displayName = item.name || `${item.firstName} ${item.lastName}`;
            const displayEmail = item.email || item.contactEmail || "-";
            const displayStatus = item.status || "Active";
            
            if (appState.currentView === 'faculty') {
                return `<tr><td><strong>${displayName}</strong></td><td>${displayEmail}</td><td><span class="badge ${displayStatus === 'Active' ? 'bg-light text-success' : 'bg-light text-warning'}" style="border-radius: 8px; padding: 8px 12px; font-weight: 700;">${displayStatus}</span></td><td class="text-end"><button class="action-btn-circle btn-danger-soft delete-btn" data-id="${item.id}"><i class="bi bi-trash"></i></button></td></tr>`;
            } else if (appState.currentView === 'students') {
                const className = item.class || item.className || "-";
                return `<tr><td><strong>${displayName}</strong></td><td>${displayEmail}</td><td><span class="badge ${displayStatus === 'Active' ? 'bg-light text-success' : 'bg-light text-danger'}" style="border-radius: 8px; padding: 8px 12px; font-weight: 700;">${displayStatus}</span></td><td>${className}</td><td class="text-end"><button class="action-btn-circle btn-danger-soft delete-btn" data-id="${item.id}"><i class="bi bi-trash"></i></button></td></tr>`;
            } else if (appState.currentView === 'classes') {
                return `<tr><td><strong>${displayName}</strong></td><td>${item.teacher}</td><td>${item.enrollment} Students</td><td>${item.date}</td></tr>`;
            }
        }).join('');
    }

    // --- ARAMA KUTUSU EVENT LISTENER ---
    searchInput.addEventListener('input', (e) => {
        renderTable(e.target.value);
    });

    // --- SİLME İŞLEMİ (DELETE DELEGATION & SİMÜLASYON) ---
    tableBody.addEventListener('click', async (e) => {
        const deleteBtn = e.target.closest('.delete-btn');
        if (deleteBtn) {
            const id = deleteBtn.getAttribute('data-id');
            const isFaculty = appState.currentView === 'faculty';
            const roleName = isFaculty ? 'Teacher' : 'Student';
            
            if (confirm(`Are you sure you want to remove this ${roleName} from the system?`)) {
                // SİMÜLASYON: Listeden silip tabloyu anında güncelliyoruz
                appState[appState.currentView] = appState[appState.currentView].filter(item => item.id.toString() !== id.toString());
                renderTable(searchInput.value); // Aramada bir şey yazıyorsa onu bozmadan yenile
                
                // BACKEND İSTEĞİ (Backend kapalıysa hata verir ama yukarıdaki kod sayesinde UI güncellenmiş olur)
                const endpoint = isFaculty ? `/teachers/${id}` : `/students/${id}`;
                await apiFetch(endpoint, 'DELETE');
            }
        }
    });

    // --- EXCEL İNDİRME İŞLEMİ ---
    exportExcelBtn.addEventListener('click', async () => {
        exportExcelBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Exporting...';
        exportExcelBtn.disabled = true;

        const endpoint = appState.currentView === 'faculty' ? '/teachers/export' : '/students/export-current';
        const filename = appState.currentView === 'faculty' ? 'Teachers_List.xlsx' : 'Students_List.xlsx';
        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) throw new Error("İndirme hatası");

            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);
        } catch (error) {
            console.error("Excel indirme başarısız:", error);
            alert("Sistem şu anda test modunda olduğu için gerçek Excel dosyası indirilemiyor.");
        } finally {
            exportExcelBtn.innerHTML = '<i class="bi bi-file-earmark-excel me-1"></i> Export to Excel';
            exportExcelBtn.disabled = false;
        }
    });

    // --- TAB TIKLAMALARI ---
    document.getElementById('showFaculty').onclick = () => { setActive('showFaculty'); loadData('faculty'); };
    document.getElementById('showStudents').onclick = () => { setActive('showStudents'); loadData('students'); };
    document.getElementById('showClasses').onclick = () => { setActive('showClasses'); loadData('classes'); };

    function setActive(id) {
        document.querySelectorAll('.clickable-card').forEach(c => c.classList.remove('active-card'));
        document.getElementById(id).classList.add('active-card');
    }

    // --- LOGOUT İŞLEMİ ---
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            window.location.href = 'log.html'; 
        });
    }


    // --- YENİ ÖĞRETMEN EKLEME (INVITE) ---
    const addTeacherForm = document.getElementById('addTeacherForm');
    
    if (addTeacherForm) {
        addTeacherForm.addEventListener('submit', async (e) => {
            e.preventDefault(); // Sayfanın yenilenmesini engelle

            // 1. Formdaki verileri topla
            const firstName = document.getElementById('tFirstName').value.trim();
            const lastName = document.getElementById('tLastName').value.trim();
            const email = document.getElementById('tEmail').value.trim();

            // Backend DTO (Data Transfer Object) yapına göre property isimlerini güncellemen gerekebilir.
            const payload = {
                firstName: firstName,
                lastName: lastName,
                email: email
            };

            // Butonu yüklenme durumuna al
            const submitBtn = addTeacherForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerText;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Sending...';
            submitBtn.disabled = true;

            try {
                const token = localStorage.getItem('token');
                
                // 2. /api/UserAuth/invite endpoint'ine POST isteği at
                const response = await fetch('https://localhost:7007/api/UserAuth/invite', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => null);
                    throw new Error(errorData?.message || `HTTP Error: ${response.status}`);
                }

                // 3. Başarılıysa UI'ı güncelle
                alert('Teacher registered and invite sent successfully.');
                
                // Formu sıfırla
                addTeacherForm.reset();
                
                // Modalı kapat (Bootstrap 5 API)
                const modalEl = document.getElementById('addTeacherModal');
                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                if (modalInstance) {
                    modalInstance.hide();
                }

                // Listeyi güncellemek istersen sahte veriye ekleyip tabloyu render edebilir veya backend'den tekrar çekebilirsin:
                // loadData('faculty');

            } catch (error) {
                console.error("Invite Error:", error);
                alert("Failed to send invite: " + error.message);
            } finally {
                // Butonu eski haline getir
                submitBtn.innerText = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Sistemi Başlat
    initApp();
});