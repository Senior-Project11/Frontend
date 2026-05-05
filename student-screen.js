document.addEventListener("DOMContentLoaded", () => {
    // --- API CONFIGURATION ---
    const BASE_URL = 'https://localhost:7007/api/student';
    
    // Uygulamanın anlık hafızası (State)
    let appState = {
        isEnrolled: false,
        currentTab: 'home',
        student: { name: "Öğrenci", initials: "Ö" },
        classInfo: {},
        assignments: []
    };

    const contentArea = document.getElementById('mainContentArea');
    const navCardsContainer = document.getElementById('navCardsContainer');
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');
    const currentStudentName = document.getElementById('currentStudent');
    const profileCircles = document.querySelectorAll('.user-profile-circle');

    // --- API FETCH HELPER ---
    // Tüm API isteklerini yöneten ana fonksiyon
    async function apiFetch(endpoint, method = 'GET', body = null) {
        const token = localStorage.getItem('token') || 'dummy-token'; 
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
            return null; // Fallback mekanizması için hata durumunda null dönüyoruz
        }
    }

    // --- 1. INIT APP ---
    // Sisteme ilk girildiğinde öğrenci verilerini ve kayıt durumunu çeker
    async function initApp() {
        contentArea.innerHTML = `<div class="text-center py-5"><div class="spinner-border text-primary"></div><p class="mt-2 text-muted">Sistem yükleniyor...</p></div>`;
        
        // /student-home-page yerine /dashboard çağırarak hasClass bilgisini alıyoruz
        const dashData = await apiFetch('/dashboard');

        if (dashData) {
            if (dashData.studentName) {
                appState.student.name = dashData.studentName;
                appState.student.initials = appState.student.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
            }
            appState.isEnrolled = dashData.hasClass === true;
            
            if (appState.isEnrolled) {
                appState.classInfo = dashData.classInfo || { name: "Class Name", teacher: "Teacher Name", cefrLevel: "Current Level" };
                appState.assignments = dashData.assignments || dashData.activeAssignments || [];
            }
        } else {
            appState.isEnrolled = false; // Backend kapalıysa simülasyon gereği kayıt ekranına düş
        }

        updateProfileUI();
        
        if (appState.isEnrolled && !dashData) {
             await fetchDashboard();
        } else {
             renderTab();
        }
    }

    function updateProfileUI() {
        if(currentStudentName) currentStudentName.innerText = appState.student.name;
        profileCircles.forEach(circle => circle.innerText = appState.student.initials);
    }

    // --- 2. FETCH DASHBOARD (GET: /dashboard) ---
    // Sınıf bilgilerini ve ödevleri çeker
    async function fetchDashboard() {
        const dashData = await apiFetch('/dashboard');

        if (dashData) {
            appState.isEnrolled = dashData.hasClass === true;
            appState.classInfo = dashData.classInfo || { name: "Class Name", teacher: "Teacher Name", cefrLevel: "Current Level" };
            appState.assignments = dashData.assignments || dashData.activeAssignments || [];
        } else {
            // MOCK DATA: Backend kapalıyken tasarımı test edebilmek için
            appState.isEnrolled = true;
            appState.classInfo = { name: "Class Name", teacher: "Teacher Name", cefrLevel: "Current Level" };
            appState.assignments = [
                { id: 1, title: "Impact of AI on Digital Finance", deadline: "April 20, 2026", status: "Pending", description: "Write an academic essay discussing how artificial intelligence is changing credit risk analysis. Make sure to include historical context and future predictions.", minWords: 250, maxWords: 500, cefr: "B2", weights: { grammar: 25, vocabulary: 25, organization: 30, content: 20 } },
                { id: 2, title: "Data Ethics", deadline: "April 22, 2026", status: "Submitted", studentText: "Analyzing data ethics is crucial in modern FinTech...", description: "Case study analysis regarding data privacy and GDPR compliance.", minWords: 150, maxWords: 300, cefr: "B1", weights: { grammar: 20, vocabulary: 20, organization: 20, content: 40 } },
                { id: 3, title: "Evolution of Digital Finance", deadline: "March 15, 2026", status: "Graded", studentText: "The evolution of digital finance marks one of the most significant shifts...", grade: 88, classAverage: 74, instructorFeedback: "Excellent historical context and strong vocabulary. Great work overall!" }
            ];
        }
        renderTab();
    }

    // --- UI RENDER LOGIC ---
    // Ekranlar arası geçişleri (Tab) yöneten ana fonksiyon
    function renderTab() {
        // --- SENARYO A: ÖĞRENCİ HENÜZ BİR SINIFA KAYITLI DEĞİLSE ---
        if (!appState.isEnrolled) {
            navCardsContainer.style.display = 'none';
            pageTitle.innerText = "Welcome to IntelliRate!";
            pageSubtitle.innerText = "You need to join a class to access your portal.";
            
            contentArea.innerHTML = `
                <div class="d-flex flex-column justify-content-center align-items-center w-100" style="min-height: 50vh;">
                    <div class="text-center w-100">
                        <div class="stat-icon-box turquoise mx-auto mb-4" style="width: 80px; height: 80px; font-size: 36px; background: rgba(100, 199, 203, 0.1);">
                            <i class="bi bi-door-open" style="color: var(--primary-turquoise);"></i>
                        </div>
                        <h3 class="fw-bold mb-2" style="color: var(--deep-blue);">Join Your First Class</h3>
                        <p class="text-muted mb-4">Enter the details provided by your instructor to enroll.</p>

                        <div class="card mx-auto text-start shadow-sm" style="max-width: 450px; border-radius: 16px; border: 1px solid var(--divider-gray);">
                            <div class="card-body p-4">
                                <form id="joinClassForm">
                                    <div class="mb-3">
                                        <label class="form-label small fw-bold text-muted text-uppercase">Class Name</label>
                                        <input type="text" class="form-control modal-input" id="joinClassName" placeholder="Enter the course name (e.g. ADV 301)" required>
                                    </div>
                                    <div class="mb-4">
                                        <label class="form-label small fw-bold text-muted text-uppercase">Enrollment Code</label>
                                        <input type="password" class="form-control modal-input" id="joinClassCode" placeholder="Enter the enrollment password" required>
                                    </div>
                                    <button type="submit" id="joinBtn" class="btn-auth w-100 py-3" style="font-size: 16px;">Enroll in Class</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // --- 3. JOIN CLASS EYLEMİ (POST: /join-class) ---
            document.getElementById('joinClassForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = document.getElementById('joinBtn');
                btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Enrolling...';
                btn.disabled = true;

                // Payload C# JoinClassDto ile tam uyumlu
                const payload = {
                    className: document.getElementById('joinClassName').value,
                    enrollmentCode: document.getElementById('joinClassCode').value
                };

                const response = await apiFetch('/join-class', 'POST', payload);

<<<<<<< Updated upstream
                if (response || !response) { // Backend hazır değilse de çalışsın (Fallback bypass)
                    appState.isEnrolled = true;
                    appState.currentTab = 'home';
                    pageTitle.innerText = "Student Portal";
                    pageSubtitle.innerText = "Track your classes, write your assignments, and manage your performance.";
                    contentArea.style.minHeight = "auto";
                    await fetchDashboard(); // Başarılı olunca dashboard'u yükle
                }
            });
            return; 
=======
                    const payload = {
                        className: document.getElementById("joinClassName").value,
                        enrollmentCode: document.getElementById("joinClassCode").value
                    };

                    const response = await apiFetch("/join-class", "POST", payload);

                    if (response && response.success !== false) {
                        appState.currentTab = "home";
                        await fetchDashboard();
                    } else {
                        console.warn("Backend kapalı veya hata verdi. Local simülasyon başlatılıyor...");
                        
                        applyDashboardData({
                            studentName: appState.student.name !== "Öğrenci" ? appState.student.name : "Demo Öğrenci",
                            studentEmail: appState.student.email !== "-" ? appState.student.email : "demo@student.com",
                            hasClass: true,
                            classInfo: {
                                className: payload.className || "Demo Sınıfı",
                                teacherName: "Demo Eğitmen",
                                classLevel: "B2 Upper Intermediate"
                            },
                            assignments: [
                                {
                                    id: 999,
                                    title: "Mock Introduction Essay",
                                    deadline: "2026-06-01",
                                    status: "Pending",
                                    description: "This is a simulated assignment because the backend is offline. Write a short essay.",
                                    minWords: 100,
                                    maxWords: 500,
                                    studentText: "",
                                    weights: { grammar: 20, vocabulary: 20, organization: 20, content: 20, mechanics: 20 }
                                }
                            ]
                        });

                        appState.currentTab = "home";
                        updateProfileUI();
                        updateDashboardCards();
                        renderTab();
                    }
                });
            }

            return;
>>>>>>> Stashed changes
        }

        // --- SENARYO B: ÖĞRENCİ SINIFA KAYITLIYSA (DASHBOARD) ---
        navCardsContainer.style.display = 'flex';

<<<<<<< Updated upstream
        if (appState.currentTab === 'home') {
            // Schedule ve Room Kaldırıldı, Sadece Name, Teacher ve Level var.
            contentArea.innerHTML = `
                <div class="table-header mb-4"><h5 class="section-title">Class Details</h5></div>
                <div class="table-responsive">
                    <table class="table premium-table align-middle">
                        <thead><tr><th>Course Name</th><th>Instructor</th><th>Level</th></tr></thead>
                        <tbody><tr>
                            <td><strong>${appState.classInfo.name}</strong></td>
                            <td>${appState.classInfo.teacher}</td>
                            <td><span class="badge bg-light text-dark border">${appState.classInfo.cefrLevel}</span></td>
                        </tr></tbody>
                    </table>
                </div>`;
        } 
        else if (appState.currentTab === 'assignments') {
            const rows = appState.assignments.filter(a => a.status !== "Graded").map(a => {
                const isSubmitted = a.status === "Submitted";
                const badgeColor = isSubmitted ? "text-success" : "text-warning";
                
                const actionButton = isSubmitted
                    ? `<button class="btn btn-sm btn-edit-brand edit-assignment-btn" data-id="${a.id}"><i class="bi bi-pencil me-1"></i> Edit Submission</button>`
                    : `<button class="btn btn-sm btn-primary-gradient write-assignment-btn" style="padding: 6px 16px; border-radius: 10px;" data-id="${a.id}"><i class="bi bi-pencil-square me-1"></i> Start Writing</button>`;

                return `<tr><td><strong>${a.title}</strong></td><td>${a.deadline}</td><td><span class="badge bg-light ${badgeColor}">${a.status}</span></td><td class="text-end">${actionButton}</td></tr>`;
            }).join('');

            contentArea.innerHTML = `<div class="table-header mb-4"><h5 class="section-title">My Assignments</h5></div><div class="table-responsive"><table class="table premium-table align-middle"><thead><tr><th>Title</th><th>Deadline</th><th>Status</th><th class="text-end">Action</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="text-center">No assignments found.</td></tr>'}</tbody></table></div>`;
            
            // Editör tıklamaları (Yeni Gönderim vs Güncelleme durumunu ayırt etmek için isEdit parametresi yolluyoruz)
            document.querySelectorAll('.write-assignment-btn').forEach(btn => btn.onclick = () => openEditor(parseInt(btn.dataset.id), false));
            document.querySelectorAll('.edit-assignment-btn').forEach(btn => btn.onclick = () => openEditor(parseInt(btn.dataset.id), true));
        }
        else if (appState.currentTab === 'grades') {
            const gradedAssignments = appState.assignments.filter(a => a.status === "Graded");
            if (gradedAssignments.length === 0) {
                contentArea.innerHTML = `<div class="table-header mb-4"><h5 class="section-title">Performance & Grades</h5></div><p class="text-muted">You do not have any published grades at the moment.</p>`;
                return;
            }
            const rows = gradedAssignments.map(a => `<tr><td><strong>${a.title}</strong></td><td><span class="fw-bold text-success">${a.grade} / 100</span></td><td><span class="text-muted">${a.classAverage}</span></td><td><span class="badge bg-light text-primary">Published</span></td><td class="text-end"><button class="btn btn-sm btn-outline-primary view-feedback-btn" data-id="${a.id}"><i class="bi bi-eye me-1"></i> View Feedback</button></td></tr>`).join('');
            contentArea.innerHTML = `<div class="table-header mb-4"><h5 class="section-title">Performance & Grades</h5></div><div class="table-responsive"><table class="table premium-table align-middle"><thead><tr><th>Assignment Title</th><th>My Score</th><th>Class Average</th><th>Status</th><th class="text-end">Details</th></tr></thead><tbody>${rows}</tbody></table></div>`;
            document.querySelectorAll('.view-feedback-btn').forEach(btn => btn.onclick = () => openFeedback(parseInt(btn.dataset.id)));
=======
        if (pageTitle) pageTitle.innerText = "Student Portal";
        if (pageSubtitle) pageSubtitle.innerText = "Track your classes, write your assignments, and manage your performance.";

        updateProfileUI();
        updateDashboardCards();

        if (appState.currentTab === "home") {
            renderHomeTab();
        } else if (appState.currentTab === "assignments") {
            renderAssignmentsTab();
        } else if (appState.currentTab === "grades") {
            renderGradesTab();
        }
    }

    // ==========================================
    // RENDER HOME TAB (TAKViM EKLENDI)
    // ==========================================
    function renderHomeTab() {
        // Ekranı Grid Sistemiyle ikiye bölüyoruz (Solda Tablo, Sağda Takvim)
        contentArea.innerHTML = `
            <div class="row g-4">
                <div class="col-lg-5">
                    <div class="table-header mb-4">
                        <h5 class="section-title">Class Details</h5>
                    </div>

                    <div class="table-responsive">
                        <table class="table premium-table align-middle border">
                            <tbody>
                                <tr>
                                    <th class="bg-light" style="width: 40%;">Course Name</th>
                                    <td><strong>${appState.classInfo.name || "---"}</strong></td>
                                </tr>
                                <tr>
                                    <th class="bg-light">Instructor</th>
                                    <td>${appState.classInfo.teacher || "---"}</td>
                                </tr>
                                <tr>
                                    <th class="bg-light">Level</th>
                                    <td>
                                        <span class="badge bg-light text-dark border">
                                            ${appState.classInfo.cefrLevel || "---"}
                                        </span>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="col-lg-7">
                    <div class="table-header mb-4">
                        <h5 class="section-title">Academic Calendar</h5>
                    </div>
                    <div id="calendar" style="background: white; border-radius: 16px; border: 1px solid var(--divider-gray); padding: 15px;"></div>
                </div>
            </div>
        `;

        // Takvim için ödev verilerini dönüştürme işlemi
        const calendarEvents = appState.assignments.map(a => {
            let eventColor = "#f59e0b"; // Varsayılan: Sarı (Pending)
            if (a.status === "Submitted") eventColor = "#3b82f6"; // Mavi (Submitted)
            if (a.status === "Published" || a.status === "Graded") eventColor = "#10b981"; // Yeşil (Graded)

            return {
                title: a.title,
                start: a.deadline,
                backgroundColor: eventColor,
                borderColor: eventColor,
                textColor: "#ffffff",
                extendedProps: { status: a.status }
            };
        });

        // Takvimi Başlatma İşlemi (setTimeout ile DOM'un hazır olmasını bekliyoruz)
        setTimeout(() => {
            const calendarEl = document.getElementById('calendar');
            if(calendarEl && typeof FullCalendar !== "undefined") {
                const calendar = new FullCalendar.Calendar(calendarEl, {
                    initialView: 'dayGridMonth',
                    height: 450, // Yüksekliği sınırladık ki çok aşağı uzamasın
                    headerToolbar: {
                        left: 'title',
                        center: '',
                        right: 'prev,next today'
                    },
                    events: calendarEvents,
                    eventClick: function(info) {
                        // Ödeve tıklandığında sekme değiştirebiliriz.
                        appState.currentTab = "assignments";
                        setActive("navAssignments");
                        renderTab();
                    }
                });
                calendar.render();
            }
        }, 100);
    }

    function renderAssignmentsTab() {
        const visibleAssignments = appState.assignments.filter(a => a.status !== "Graded" && a.status !== "Published");

        const rows = visibleAssignments.map(a => {
            const isSubmitted = a.status === "Submitted";
            const badgeColor = isSubmitted ? "text-success" : "text-warning";

            const actionButton = isSubmitted
                ? `<button class="btn btn-sm btn-edit-brand edit-assignment-btn" data-id="${a.id}">
                        <i class="bi bi-pencil me-1"></i> Edit Submission
                   </button>`
                : `<button class="btn btn-sm btn-primary-gradient write-assignment-btn" style="padding: 6px 16px; border-radius: 10px;" data-id="${a.id}">
                        <i class="bi bi-pencil-square me-1"></i> Start Writing
                   </button>`;

            return `
                <tr>
                    <td><strong>${a.title}</strong></td>
                    <td>${a.deadline}</td>
                    <td><span class="badge bg-light ${badgeColor}">${a.status}</span></td>
                    <td class="text-end">${actionButton}</td>
                </tr>
            `;
        }).join("");

        contentArea.innerHTML = `
            <div class="table-header mb-4">
                <h5 class="section-title">My Assignments</h5>
            </div>

            <div class="table-responsive">
                <table class="table premium-table align-middle">
                    <thead>
                        <tr>
                            <th>Title</th>
                            <th>Deadline</th>
                            <th>Status</th>
                            <th class="text-end">Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${rows || `<tr><td colspan="4" class="text-center">No assignments found.</td></tr>`}
                    </tbody>
                </table>
            </div>
        `;

        document.querySelectorAll(".write-assignment-btn").forEach(btn => {
            btn.onclick = () => openEditor(parseInt(btn.dataset.id), false);
        });

        document.querySelectorAll(".edit-assignment-btn").forEach(btn => {
            btn.onclick = () => openEditor(parseInt(btn.dataset.id), true);
        });
    }

    async function renderGradesTab() {
        contentArea.innerHTML = `
            <div class="table-header mb-4">
                <h5 class="section-title">Performance & Grades</h5>
            </div>
            <div class="text-center py-5">
                <div class="spinner-border text-primary" role="status"></div>
                <p class="mt-2 text-muted">Fetching your grades...</p>
            </div>
        `;

        let grades = await apiFetch("/grades");

        if (!grades || grades.success === false || grades.length === 0) {
            console.warn("Backend kapalı veya veri boş. Test amaçlı Mock (sahte) not verisi yükleniyor...");
            grades = [
                {
                    assignmentTitle: "Advanced Cyber Law Ethics",
                    myScore: 92,
                    classAverage: 78,
                    status: "Published",
                    submissionId: 101,
                    feedback: "Excellent analysis. Your arguments regarding GDPR are well structured and very persuasive."
                },
                {
                    assignmentTitle: "B2 Upper Intermediate Final Essay",
                    myScore: 85,
                    classAverage: 80,
                    status: "Published",
                    submissionId: 102,
                    feedback: "Good vocabulary usage and strong grammar. However, your organization needs a bit more work in the second paragraph."
                }
            ];
>>>>>>> Stashed changes
        }
    }

    // --- EDITOR (SUBMIT & UPDATE LOGIC) ---
    // isEdit parametresi false ise POST (Submit), true ise PUT (Update) çalışacak
    function openEditor(assignmentId, isEdit) {
        const assignment = appState.assignments.find(a => a.id === assignmentId);
        if(!assignment) return;
        navCardsContainer.style.display = 'none';

        // Buton yazısını ve editör içindeki mevcut metni duruma göre ayarla
        const btnText = isEdit ? "Update Assignment" : "Submit Assignment";
        const prefilledText = isEdit && assignment.studentText ? assignment.studentText : "";

        contentArea.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h4 class="fw-bold" style="color: var(--deep-blue);">${assignment.title} ${isEdit ? '<span class="badge bg-light text-secondary fs-6 ms-2">Editing</span>' : ''}</h4>
                <button class="btn btn-light" id="backToListBtn"><i class="bi bi-arrow-left me-2"></i>Go Back</button>
            </div>
            <div class="row g-4">
                <div class="col-md-4">
                    <div class="assignment-req-card">
                        <h6 class="fw-bold mb-4" style="color: var(--primary-turquoise);">Requirements</h6>
                        <span class="req-label">Description</span>
                        <p class="req-value" style="font-weight: 400; font-size: 13px;">${assignment.description}</p>
                        <span class="req-label">Word Count</span>
                        <div class="req-value d-flex align-items-center"><span class="badge bg-light text-dark border me-2">Min: ${assignment.minWords}</span><span class="badge bg-light text-dark border">Max: ${assignment.maxWords}</span></div>
                        <span class="req-label mb-2">Grading Weights</span>
                        <div class="row g-2">
                            <div class="col-6"><div class="weight-box"><small class="text-muted d-block">Grammar</small><strong>${assignment.weights.grammar}%</strong></div></div>
                            <div class="col-6"><div class="weight-box"><small class="text-muted d-block">Vocab</small><strong>${assignment.weights.vocabulary}%</strong></div></div>
                            <div class="col-6"><div class="weight-box"><small class="text-muted d-block">Organization</small><strong>${assignment.weights.organization}%</strong></div></div>
                            <div class="col-6"><div class="weight-box"><small class="text-muted d-block">Content</small><strong>${assignment.weights.content}%</strong></div></div>
                            <div class="col-12"><div class="weight-box"><small class="text-muted d-block">Mechanics</small><strong>${assignment.weights.mechanics}%</strong></div></div>
                        </div>
                    </div>
                </div>
                <div class="col-md-8">
                    <textarea class="student-textarea" id="assignmentText" placeholder="Start typing your essay here...">${prefilledText}</textarea>
                    <div class="word-counter-box">
                        <div>Words: <span id="wordCountDisplay" class="word-count-invalid">0</span> <span class="small fw-normal text-muted ms-2">(Target: ${assignment.minWords} - ${assignment.maxWords})</span></div>
                        <button class="btn-auth px-4" id="submitAssignmentBtn" disabled>${btnText}</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('backToListBtn').onclick = () => { appState.currentTab = 'assignments'; renderTab(); };

        const textarea = document.getElementById('assignmentText');
        const wordCountDisplay = document.getElementById('wordCountDisplay');
        const submitBtn = document.getElementById('submitAssignmentBtn');

        // Kelime sayacını canlı güncelleyen fonksiyon
        const updateWordCount = () => {
            const text = textarea.value.trim();
            const wordCount = text.length > 0 ? text.split(/\s+/).length : 0;
            wordCountDisplay.innerText = wordCount;

            if (wordCount >= assignment.minWords && wordCount <= assignment.maxWords) {
                wordCountDisplay.className = 'word-count-valid'; submitBtn.disabled = false;
            } else {
                wordCountDisplay.className = 'word-count-invalid'; submitBtn.disabled = true;
            }
        };
        
        textarea.addEventListener('input', updateWordCount);
        updateWordCount(); // Editör açıldığında (özellikle edit modunda) sayacı hemen tetikle

        // --- 4 & 5. SUBMIT VEYA UPDATE EYLEMİ ---
        submitBtn.addEventListener('click', async () => {
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing...';
            submitBtn.disabled = true;

            let response;
            
            // isEdit (Düzenleme modu) açık mı kapalı mı kontrolü
            if (isEdit) {
                // PUT: /update-submission (C# UpdateSubmissionDto'su baz alındı)
                const payload = { 
                    submissionId: assignment.id, 
                    newSubmissionText: textarea.value 
                };
                response = await apiFetch('/update-submission', 'PUT', payload);
            } else {
                // POST: /submit-assignment
                const payload = { 
                    assignmentId: assignment.id, 
                    submissionText: textarea.value 
                };
                response = await apiFetch('/submit-assignment', 'POST', payload);
            }

<<<<<<< Updated upstream
            if (response || !response) { 
                assignment.status = "Submitted";
                assignment.studentText = textarea.value; 
                appState.currentTab = 'assignments';
=======
            if ((response && response.success !== false) || response === null) {
                assignment.studentText = textarea.value;
                assignment.status = "Submitted";
                
                if(response !== null) {
                   await fetchDashboard();
                }

                appState.currentTab = "assignments";
>>>>>>> Stashed changes
                renderTab();
            }
        });
    }

    // --- FEEDBACK VIEWER (Notlar sekmesinden açılan ekran) ---
    function openFeedback(assignmentId) {
        const assignment = appState.assignments.find(a => a.id === assignmentId);
        if(!assignment) return;
        navCardsContainer.style.display = 'none';

        contentArea.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <div><h4 class="fw-bold mb-1" style="color: var(--deep-blue);">${assignment.title}</h4><span class="badge bg-light text-success"><i class="bi bi-check-circle me-1"></i>Graded</span></div>
                <button class="btn btn-light" id="backToGradesBtn"><i class="bi bi-arrow-left me-2"></i>Back to Grades</button>
            </div>
            <div class="row g-4 flex-md-row-reverse">
                <div class="col-md-4"><div class="feedback-card text-center"><h6 class="req-label mb-4 text-center">Instructor Evaluation</h6><div class="score-circle"><span class="score-val">${assignment.grade}</span><span class="score-max">/ 100</span></div><div class="avg-badge">Class Average: ${assignment.classAverage}</div><div class="text-start mt-3"><span class="req-label">Instructor's Notes:</span><div class="feedback-text-box">${assignment.instructorFeedback}</div></div></div></div>
                <div class="col-md-8"><h6 class="req-label mb-3">Your Submission</h6><div class="student-submission-read">${assignment.studentText}</div></div>
            </div>
        `;
        document.getElementById('backToGradesBtn').onclick = () => { appState.currentTab = 'grades'; renderTab(); };
    }

<<<<<<< Updated upstream
    // --- PASSWORD VALIDATION (ResetPasswordRequestDto'ya uygun) ---
    const currentPwd = document.getElementById('currentPwd');
    const newPwd = document.getElementById('newPwd');
    const confirmPwd = document.getElementById('confirmPwd');
    const updatePwdBtn = document.getElementById('updatePwdBtn');
    const securityForm = document.getElementById('securityForm');
    const successMsg = document.getElementById('passwordSuccessMsg');

    const reqLength = document.getElementById('req-length');
    const reqCases = document.getElementById('req-cases');
    const reqNumber = document.getElementById('req-number');
    const reqSpecial = document.getElementById('req-special');
=======
    async function openGradeDetail(submissionId) {
        let detail = await apiFetch(`/grades/${submissionId}`);

        if (!detail || detail.success === false) {
            console.warn("Backend kapalı, detaylar için Mock veri kullanılıyor...");
            
            detail = {
                assignmentTitle: submissionId === 101 ? "Advanced Cyber Law Ethics" : "B2 Upper Intermediate Final Essay",
                status: "Published",
                myScore: submissionId === 101 ? 92 : 85,
                classAverage: submissionId === 101 ? 78 : 80,
                feedback: submissionId === 101 
                    ? "Excellent analysis. Your arguments regarding GDPR are well structured and very persuasive." 
                    : "Good vocabulary usage and strong grammar. However, your organization needs a bit more work in the second paragraph.",
                submissionText: "This is a mock submission text because the backend is offline.\n\nIn today's digital age, the importance of data privacy cannot be overstated. When evaluating the impact of modern legal frameworks, it is clear that regulations like GDPR have fundamentally shifted how corporations handle personal information. Our society is evolving rapidly, and the laws must keep pace to protect individuals from unauthorized data exploitation..."
            };
        }

        if (navCardsContainer) navCardsContainer.style.display = "none";

        contentArea.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 class="fw-bold mb-1" style="color: var(--deep-blue);">${detail.assignmentTitle ?? "-"}</h4>
                    <span class="badge bg-light text-success">
                        <i class="bi bi-check-circle me-1"></i>${detail.status ?? "Published"}
                    </span>
                </div>

                <button class="btn btn-light" id="backToGradesBtn">
                    <i class="bi bi-arrow-left me-2"></i>Back to Grades
                </button>
            </div>

            <div class="row g-4 flex-md-row-reverse">
                <div class="col-md-4">
                    <div class="feedback-card text-center">
                        <h6 class="req-label mb-4 text-center">Instructor Evaluation</h6>

                        <div class="score-circle">
                            <span class="score-val">${detail.myScore ?? "-"}</span>
                            <span class="score-max">/ 100</span>
                        </div>

                        <div class="avg-badge">Class Average: ${detail.classAverage ?? "-"}</div>

                        <div class="text-start mt-3">
                            <span class="req-label">Instructor's Notes:</span>
                            <div class="feedback-text-box">${detail.feedback || "-"}</div>
                        </div>
                    </div>
                </div>

                <div class="col-md-8">
                    <h6 class="req-label mb-3">Your Submission</h6>
                    <div class="student-submission-read">${detail.submissionText || "-"}</div>
                </div>
            </div>
        `;

        document.getElementById("backToGradesBtn").onclick = () => {
            appState.currentTab = "grades";
            renderTab();
        };
    }

    const currentPwd = document.getElementById("currentPwd");
    const newPwd = document.getElementById("newPwd");
    const confirmPwd = document.getElementById("confirmPwd");
    const updatePwdBtn = document.getElementById("updatePwdBtn");
    const securityForm = document.getElementById("securityForm");
    const successMsg = document.getElementById("passwordSuccessMsg");

    const reqLength = document.getElementById("req-length");
    const reqCases = document.getElementById("req-cases");
    const reqNumber = document.getElementById("req-number");
    const reqSpecial = document.getElementById("req-special");
>>>>>>> Stashed changes

    function validatePassword() {
        if(!newPwd || !confirmPwd || !currentPwd) return;

        const val = newPwd.value;
        const confirmVal = confirmPwd.value;
        const currentVal = currentPwd.value;
        let isValid = true;

        if (val.length >= 8) { reqLength.classList.add('valid'); } else { reqLength.classList.remove('valid'); isValid = false; }
        if (/(?=.*[a-z])(?=.*[A-Z])/.test(val)) { reqCases.classList.add('valid'); } else { reqCases.classList.remove('valid'); isValid = false; }
        if (/(?=.*\d)/.test(val)) { reqNumber.classList.add('valid'); } else { reqNumber.classList.remove('valid'); isValid = false; }
        if (/(?=.*[^a-zA-Z0-9\s])/.test(val)) { reqSpecial.classList.add('valid'); } else { reqSpecial.classList.remove('valid'); isValid = false; }
        if (val !== confirmVal || val === "" || currentVal.trim() === "") { isValid = false; }

        updatePwdBtn.disabled = !isValid;
    }

    if(newPwd) newPwd.addEventListener('input', validatePassword);
    if(confirmPwd) confirmPwd.addEventListener('input', validatePassword);
    if(currentPwd) currentPwd.addEventListener('input', validatePassword);

    if(securityForm) {
        securityForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            successMsg.classList.remove('d-none');
            securityForm.reset();
            validatePassword();
            setTimeout(() => { successMsg.classList.add('d-none'); }, 4000);
        });
    }

    // --- NAVIGATION TABS ---
    document.getElementById('navHome').onclick = () => { setActive('navHome'); appState.currentTab = 'home'; renderTab(); };
    document.getElementById('navAssignments').onclick = () => { setActive('navAssignments'); appState.currentTab = 'assignments'; renderTab(); };
    document.getElementById('navGrades').onclick = () => { setActive('navGrades'); appState.currentTab = 'grades'; renderTab(); };

    function setActive(id) {
        document.querySelectorAll('.clickable-card').forEach(c => c.classList.remove('active-card'));
        document.getElementById(id).classList.add('active-card');
    }

    // --- LOGOUT İŞLEMİ ---
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            // LocalStorage'daki yetki token'ını temizle
            localStorage.removeItem('token');
            // Giriş sayfasına yönlendir (Eğer projedeki login sayfası farklıysa 'index.html' kısmını değiştirebilirsin)
            window.location.href = 'log.html'; 
        });
    }

    // Sistemi başlat
    initApp();
});


