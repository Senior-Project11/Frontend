document.addEventListener("DOMContentLoaded", () => {
    const BASE_URL = "https://localhost:7007/api/student";
    const AUTH_URL = "https://localhost:7007/api/UserAuth";
    const LOGIN_PAGE = "log.html";

    let appState = {
        isEnrolled: false,
        currentTab: "home",
        student: {
            name: "Öğrenci",
            email: "-",
            initials: "Ö"
        },
        classInfo: {},
        assignments: []
    };

    const contentArea = document.getElementById("mainContentArea");
    const navCardsContainer = document.getElementById("navCardsContainer");
    const pageTitle = document.getElementById("pageTitle");
    const pageSubtitle = document.getElementById("pageSubtitle");
    const currentStudentName = document.getElementById("currentStudent");
    const profileCircles = document.querySelectorAll(".user-profile-circle");

    async function apiFetch(endpoint, method = "GET", body = null) {
        const token = localStorage.getItem("token");

        const options = {
            method,
            headers: {
                "Content-Type": "application/json"
            }
        };

        if (token) {
            options.headers.Authorization = `Bearer ${token}`;
        }

        if (body) {
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, options);

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("token");
                window.location.href = LOGIN_PAGE;
                return null;
            }

            if (!response.ok) {
                let errorMessage = `HTTP error: ${response.status}`;

                try {
                    const errorData = await response.json();
                    errorMessage = errorData.message || errorData.error || JSON.stringify(errorData);
                } catch {
                    errorMessage = await response.text();
                }

                return { success: false, message: errorMessage };
            } 

            const contentType = response.headers.get("content-type");

            if (contentType && contentType.includes("application/json")) {
                return await response.json();
            }

            return await response.text();
        } catch (error) {
            console.error("API Hatası:", error);
            return null;
        }
    }

    function getInitials(name) {
        if (!name) return "Ö";

        return name
            .trim()
            .split(" ")
            .filter(Boolean)
            .map(x => x[0])
            .join("")
            .substring(0, 2)
            .toUpperCase();
    }

    function normalizeAssignment(a) {
        const weights = a.weights || {};

        return {
            id: a.id ?? a.assignmentId ?? a.AssignmentId,
            assignmentId: a.assignmentId ?? a.id ?? a.AssignmentId,
            submissionId: a.submissionId ?? a.SubmissionId ?? null,
            title: a.title ?? a.assignmentTitle ?? a.AssignmentTitle ?? "-",
            deadline: a.deadline ?? a.assignmentDeadline ?? a.AssignmentDeadline ?? "-",
            status: a.status ?? a.Status ?? "Pending",
            description: a.description ?? a.assignmentDescription ?? a.AssignmentDescription ?? "-",
            minWords: a.minWords ?? a.MinWords ?? 0,
            maxWords: a.maxWords ?? a.MaxWords ?? 9999,
            studentText: a.studentText ?? a.submissionText ?? a.SubmissionText ?? "",
            grade: a.grade ?? a.myScore ?? a.MyScore ?? null,
            classAverage: a.classAverage ?? a.ClassAverage ?? null,
            instructorFeedback: a.instructorFeedback ?? a.feedback ?? a.Feedback ?? "-",
            weights: {
                grammar: weights.grammar ?? weights.GrammerWeight ?? weights.grammerWeight ?? a.grammerWeight ?? a.GrammerWeight ?? 0,
                vocabulary: weights.vocabulary ?? weights.VocabularyWeight ?? a.vocabularyWeight ?? a.VocabularyWeight ?? 0,
                organization: weights.organization ?? weights.OrganizationWeight ?? a.organizationWeight ?? a.OrganizationWeight ?? 0,
                content: weights.content ?? weights.ContentWeight ?? a.contentWeight ?? a.ContentWeight ?? 0,
                mechanics: weights.mechanics ?? weights.MechanicsWeight ?? a.mechanicsWeight ?? a.MechanicsWeight ?? 0
            }
        };
    }

    function applyDashboardData(dashData) {
        if (!dashData) {
            appState.isEnrolled = false;
            return;
        }

        appState.student.name = dashData.studentName || dashData.fullName || appState.student.name;
        appState.student.email = dashData.studentEmail || dashData.email || appState.student.email;
        appState.student.initials = getInitials(appState.student.name);

        appState.isEnrolled = dashData.hasClass === true;

        appState.classInfo = {
            classId: dashData.classInfo?.classId ?? dashData.classId ?? null,
            name: dashData.classInfo?.name ?? dashData.classInfo?.className ?? dashData.className ?? "---",
            teacher: dashData.classInfo?.teacher ?? dashData.classInfo?.teacherName ?? "Teacher Name",
            cefrLevel: dashData.classInfo?.cefrLevel ?? dashData.classInfo?.classLevel ?? "Current Level"
        };

        const rawAssignments = dashData.assignments || dashData.activeAssignments || [];
        appState.assignments = rawAssignments.map(normalizeAssignment);
    }

    async function initApp() {
        if (!contentArea) return;

        contentArea.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary"></div>
                <p class="mt-2 text-muted">Sistem yükleniyor...</p>
            </div>
        `;

        const dashData = await apiFetch("/dashboard");
        applyDashboardData(dashData);

        updateProfileUI();
        updateDashboardCards();
        renderTab();
    }

    async function fetchDashboard() {
        const dashData = await apiFetch("/dashboard");
        applyDashboardData(dashData);

        updateProfileUI();
        updateDashboardCards();
        renderTab();
    }

    function updateProfileUI() {
        if (currentStudentName) {
            currentStudentName.innerText = appState.student.name;
        }

        profileCircles.forEach(circle => {
            circle.innerText = appState.student.initials;
        });

        const modalStudentName = document.getElementById("modalStudentName");
        const modalStudentEmail = document.getElementById("modalStudentEmail");
        const modalProfileCircle = document.getElementById("modalProfileCircle");

        if (modalStudentName) modalStudentName.innerText = appState.student.name;
        if (modalStudentEmail) modalStudentEmail.innerText = appState.student.email || "-";
        if (modalProfileCircle) modalProfileCircle.innerText = appState.student.initials;
    }

    function updateDashboardCards() {
        const cardClassName = document.getElementById("cardClassName");
        const cardPendingCount = document.getElementById("cardPendingCount");
        const cardNextDue = document.getElementById("cardNextDue");

        if (cardClassName) {
            cardClassName.innerText = appState.classInfo?.name || "---";
        }

        const pendingAssignments = appState.assignments.filter(a => a.status === "Pending");

        if (cardPendingCount) {
            cardPendingCount.innerText = `${pendingAssignments.length} Pending`;
        }

        if (cardNextDue) {
            const next = pendingAssignments[0];
            cardNextDue.innerText = next ? next.deadline : "No Due Dates";
        }
    }

    function renderTab() {
        if (!appState.isEnrolled) {
            if (navCardsContainer) navCardsContainer.style.display = "none";
            if (pageTitle) pageTitle.innerText = "Welcome to IntelliRate!";
            if (pageSubtitle) pageSubtitle.innerText = "You need to join a class to access your portal.";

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
                                        <input type="text" class="form-control modal-input" id="joinClassName" placeholder="Enter the course name" required>
                                    </div>

                                    <div class="mb-4">
                                        <label class="form-label small fw-bold text-muted text-uppercase">Enrollment Code</label>
                                        <input type="password" class="form-control modal-input" id="joinClassCode" placeholder="Enter the enrollment password" required>
                                    </div>

                                    <button type="submit" id="joinBtn" class="btn-auth w-100 py-3" style="font-size: 16px;">
                                        Enroll in Class
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            const joinClassForm = document.getElementById("joinClassForm");

            if (joinClassForm) {
                joinClassForm.addEventListener("submit", async e => {
                    e.preventDefault();

                    const btn = document.getElementById("joinBtn");
                    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Enrolling...`;
                    btn.disabled = true;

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
        }

        if (navCardsContainer) navCardsContainer.style.display = "flex";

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
        }

        const rows = grades.map(g => `
            <tr>
                <td><strong>${g.assignmentTitle ?? "-"}</strong></td>
                <td><span class="fw-bold text-success">${g.myScore ?? "-"} / 100</span></td>
                <td><span class="text-muted">${g.classAverage ?? "-"}</span></td>
                <td><span class="badge bg-light text-primary">${g.status ?? "Pending"}</span></td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-primary view-grade-detail-btn" data-id="${g.submissionId}">
                        <i class="bi bi-eye me-1"></i> View Feedback
                    </button>
                </td>
            </tr>
        `).join("");

        contentArea.innerHTML = `
            <div class="table-header mb-4">
                <h5 class="section-title">Performance & Grades</h5>
            </div>

            <div class="table-responsive">
                <table class="table premium-table align-middle">
                    <thead>
                        <tr>
                            <th>Assignment Title</th>
                            <th>My Score</th>
                            <th>Class Average</th>
                            <th>Status</th>
                            <th class="text-end">Details</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;

        document.querySelectorAll(".view-grade-detail-btn").forEach(btn => {
            btn.onclick = () => openGradeDetail(parseInt(btn.dataset.id));
        });
    }

    function openEditor(assignmentId, isEdit) {
        const assignment = appState.assignments.find(a => a.id === assignmentId);
        if (!assignment) return;

        if (navCardsContainer) navCardsContainer.style.display = "none";

        const btnText = isEdit ? "Update Assignment" : "Submit Assignment";
        const prefilledText = isEdit && assignment.studentText ? assignment.studentText : "";

        contentArea.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h4 class="fw-bold" style="color: var(--deep-blue);">
                    ${assignment.title}
                    ${isEdit ? `<span class="badge bg-light text-secondary fs-6 ms-2">Editing</span>` : ""}
                </h4>

                <button class="btn btn-light" id="backToListBtn">
                    <i class="bi bi-arrow-left me-2"></i>Go Back
                </button>
            </div>

            <div class="row g-4">
                <div class="col-md-4">
                    <div class="assignment-req-card">
                        <h6 class="fw-bold mb-4" style="color: var(--primary-turquoise);">Requirements</h6>

                        <span class="req-label">Description</span>
                        <p class="req-value" style="font-weight: 400; font-size: 13px;">${assignment.description}</p>

                        <span class="req-label">Word Count</span>
                        <div class="req-value d-flex align-items-center">
                            <span class="badge bg-light text-dark border me-2">Min: ${assignment.minWords}</span>
                            <span class="badge bg-light text-dark border">Max: ${assignment.maxWords}</span>
                        </div>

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
                        <div>
                            Words:
                            <span id="wordCountDisplay" class="word-count-invalid">0</span>
                            <span class="small fw-normal text-muted ms-2">
                                Target: ${assignment.minWords} - ${assignment.maxWords}
                            </span>
                        </div>

                        <button class="btn-auth px-4" id="submitAssignmentBtn" disabled>${btnText}</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById("backToListBtn").onclick = () => {
            appState.currentTab = "assignments";
            renderTab();
        };

        const textarea = document.getElementById("assignmentText");
        const wordCountDisplay = document.getElementById("wordCountDisplay");
        const submitBtn = document.getElementById("submitAssignmentBtn");

        const updateWordCount = () => {
            const text = textarea.value.trim();
            const wordCount = text.length > 0 ? text.split(/\s+/).length : 0;

            wordCountDisplay.innerText = wordCount;

            if (wordCount >= assignment.minWords && wordCount <= assignment.maxWords) {
                wordCountDisplay.className = "word-count-valid";
                submitBtn.disabled = false;
            } else {
                wordCountDisplay.className = "word-count-invalid";
                submitBtn.disabled = true;
            }
        };

        textarea.addEventListener("input", updateWordCount);
        updateWordCount();

        submitBtn.addEventListener("click", async () => {
            submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Processing...`;
            submitBtn.disabled = true;

            let response;

            if (isEdit) {
                const payload = {
                    submissionId: assignment.submissionId,
                    newSubmissionText: textarea.value
                };

                response = await apiFetch("/update-submission", "PUT", payload);
            } else {
                const payload = {
                    assignmentId: assignment.assignmentId,
                    submissionText: textarea.value
                };

                response = await apiFetch("/submit-assignment", "POST", payload);
            }

            if ((response && response.success !== false) || response === null) {
                assignment.studentText = textarea.value;
                assignment.status = "Submitted";
                
                if(response !== null) {
                   await fetchDashboard();
                }

                appState.currentTab = "assignments";
                renderTab();
            } else {
                alert(response?.message || "Submission failed. Please try again.");
                submitBtn.innerHTML = btnText;
                updateWordCount();
            }
        });
    }

    function openFeedback(assignmentId) {
        const assignment = appState.assignments.find(a => a.id === assignmentId);
        if (!assignment) return;

        if (navCardsContainer) navCardsContainer.style.display = "none";

        contentArea.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 class="fw-bold mb-1" style="color: var(--deep-blue);">${assignment.title}</h4>
                    <span class="badge bg-light text-success">
                        <i class="bi bi-check-circle me-1"></i>Graded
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
                            <span class="score-val">${assignment.grade ?? "-"}</span>
                            <span class="score-max">/ 100</span>
                        </div>
                        <div class="avg-badge">Class Average: ${assignment.classAverage ?? "-"}</div>
                        <div class="text-start mt-3">
                            <span class="req-label">Instructor's Notes:</span>
                            <div class="feedback-text-box">${assignment.instructorFeedback || "-"}</div>
                        </div>
                    </div>
                </div>

                <div class="col-md-8">
                    <h6 class="req-label mb-3">Your Submission</h6>
                    <div class="student-submission-read">${assignment.studentText || "-"}</div>
                </div>
            </div>
        `;

        document.getElementById("backToGradesBtn").onclick = () => {
            appState.currentTab = "grades";
            renderTab();
        };
    }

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

    function validatePassword() {
        if (!newPwd || !confirmPwd || !currentPwd || !updatePwdBtn) return;

        const val = newPwd.value;
        const confirmVal = confirmPwd.value;
        const currentVal = currentPwd.value;

        const hasLength = val.length >= 8;
        const hasCases = /(?=.*[a-z])(?=.*[A-Z])/.test(val);
        const hasNumber = /(?=.*\d)/.test(val);
        const hasSpecial = /(?=.*[^a-zA-Z0-9\s])/.test(val);
        const matches = val === confirmVal && val !== "";
        const hasCurrent = currentVal.trim() !== "";

        if (reqLength) reqLength.classList.toggle("valid", hasLength);
        if (reqCases) reqCases.classList.toggle("valid", hasCases);
        if (reqNumber) reqNumber.classList.toggle("valid", hasNumber);
        if (reqSpecial) reqSpecial.classList.toggle("valid", hasSpecial);

        updatePwdBtn.disabled = !(hasLength && hasCases && hasNumber && hasSpecial && matches && hasCurrent);
    }

    if (newPwd) newPwd.addEventListener("input", validatePassword);
    if (confirmPwd) confirmPwd.addEventListener("input", validatePassword);
    if (currentPwd) currentPwd.addEventListener("input", validatePassword);

    if (securityForm) {
        securityForm.addEventListener("submit", async e => {
            e.preventDefault();

            const token = localStorage.getItem("token");

            const payload = {
                currentPassword: currentPwd.value,
                newPassword: newPwd.value,
                confirmNewPassword: confirmPwd.value
            };

            try {
                const response = await fetch(`${AUTH_URL}/change-password`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                });

                let result;

                try {
                    result = await response.json();
                } catch {
                    result = { message: "Unexpected response from server." };
                }  

                if (!response.ok) {
                    successMsg.classList.remove("d-none", "alert-success");
                    successMsg.classList.add("alert-warning");
                    successMsg.innerText = result.message || "Password change failed.";
                    return;
                }

                successMsg.classList.remove("d-none", "alert-warning");
                successMsg.classList.add("alert-success");
                successMsg.innerText = result.message || "Password changed successfully.";

                securityForm.reset();
                validatePassword();

                setTimeout(() => {
                    successMsg.classList.add("d-none");
                }, 4000);

            } catch (error) {
                successMsg.classList.remove("d-none", "alert-success");
                successMsg.classList.add("alert-warning");
                successMsg.innerText = error.message || "Password change failed.";
            }
        
        });
    }

    const navHome = document.getElementById("navHome");
    const navAssignments = document.getElementById("navAssignments");
    const navGrades = document.getElementById("navGrades");

    if (navHome) {
        navHome.onclick = () => {
            setActive("navHome");
            appState.currentTab = "home";
            renderTab();
        };
    }

    if (navAssignments) {
        navAssignments.onclick = () => {
            setActive("navAssignments");
            appState.currentTab = "assignments";
            renderTab();
        };
    }

    if (navGrades) {
        navGrades.onclick = () => {
            setActive("navGrades");
            appState.currentTab = "grades";
            renderTab();
        };
    }

    function setActive(id) {
        document.querySelectorAll(".clickable-card").forEach(c => c.classList.remove("active-card"));

        const selected = document.getElementById(id);
        if (selected) selected.classList.add("active-card");
    }

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("token");
            window.location.href = LOGIN_PAGE;
        });
    }  

    initApp();
});