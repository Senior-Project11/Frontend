document.addEventListener("DOMContentLoaded", () => {
    const BASE_URL = "https://localhost:7007/api/student";
    const AUTH_URL = "https://localhost:7007/api/UserAuth";
    const LOGIN_PAGE = "log.html";

    let studentCalendarDate = new Date();

    const studentMonthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    let appState = {
        isEnrolled: false,
        currentTab: "home",
        student: {
            name: "Student",
            email: "-",
            initials: "S"
        },
        classInfo: {},
        assignments: [],
        calendarAssignments: []
    };

    const contentArea = document.getElementById("mainContentArea");
    const navCardsContainer = document.getElementById("navCardsContainer");
    const pageTitle = document.getElementById("pageTitle");
    const pageSubtitle = document.getElementById("pageSubtitle");
    const currentStudentName = document.getElementById("currentStudent");
    const profileCircles = document.querySelectorAll(".user-profile-circle");

    function notify(message, type = "info") {
        if (typeof showToast === "function") {
            showToast(message, type);
        } else {
            alert(message);
        }
    }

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
                notify("Session expired. Please login again.", "warning");

                setTimeout(() => {
                    window.location.href = LOGIN_PAGE;
                }, 1200);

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
            console.error("API Error:", error);
            notify("Could not connect to the server. Please check backend connection.", "error");
            return null;
        }
    }

    function getInitials(name) {
        if (!name) return "S";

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
        if (!dashData || dashData.success === false) {
            appState.isEnrolled = false;
            return;
        }

        appState.calendarAssignments = dashData.calendarAssignments || [];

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
                <p class="mt-2 text-muted">System is loading...</p>
            </div>
        `;

        const dashData = await apiFetch("/dashboard");

        if (dashData?.success === false) {
            notify(dashData.message || "Dashboard could not be loaded.", "error");
        }

        applyDashboardData(dashData);
        updateProfileUI();
        updateDashboardCards();
        renderTab();
    }

    async function fetchDashboard() {
        const dashData = await apiFetch("/dashboard");

        if (dashData?.success === false) {
            notify(dashData.message || "Dashboard could not be refreshed.", "error");
            return;
        }

        applyDashboardData(dashData);
        updateProfileUI();
        updateDashboardCards();
        renderTab();
        renderStudentCalendar();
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
                    const className = document.getElementById("joinClassName").value.trim();
                    const enrollmentCode = document.getElementById("joinClassCode").value.trim();

                    if (!className || !enrollmentCode) {
                        notify("Please enter class name and enrollment code.", "warning");
                        return;
                    }

                    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Enrolling...`;
                    btn.disabled = true;

                    const payload = {
                        className,
                        enrollmentCode
                    };

                    const response = await apiFetch("/join-class", "POST", payload);

                    if (response && response.success !== false) {
                        notify("Class enrollment successful.", "success");
                        appState.currentTab = "home";
                        await fetchDashboard();
                    } else {
                        notify(response?.message || "Class enrollment failed. Please check class name or enrollment code.", "error");
                        btn.innerHTML = "Enroll in Class";
                        btn.disabled = false;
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

    function renderHomeTab() {
        contentArea.innerHTML = `
            <div class="student-dashboard-lower">
                <div class="student-class-card-enhanced">
                    <h5>Class Details</h5>

                    <div class="student-class-grid">
                        <div class="student-class-info-box">
                            <span>Course Name</span>
                            <strong>${appState.classInfo.name || "---"}</strong>
                        </div>

                        <div class="student-class-info-box">
                            <span>Instructor</span>
                            <strong>${appState.classInfo.teacher || "---"}</strong>
                        </div>

                        <div class="student-class-info-box">
                            <span>Level</span>
                            <strong>${appState.classInfo.cefrLevel || "---"}</strong>
                        </div>
                    </div>
                </div>

                <div class="student-calendar-card">
                    <div class="student-calendar-header">
                        <h3>Calendar & Notifications</h3>

                        <div class="student-calendar-controls">
                            <button id="studentPrevMonth">‹</button>
                            <h4 id="studentMonthYear"></h4>
                            <button id="studentNextMonth">›</button>
                        </div>
                    </div>

                    <div id="studentCalendar" class="student-calendar"></div>
                </div>
            </div>
        `;

        setupStudentCalendarEvents();
        renderStudentCalendar();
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
        const grades = await apiFetch("/grades");

        if (!grades || grades.success === false || grades.length === 0) {
            contentArea.innerHTML = `
                <div class="table-header mb-4">
                    <h5 class="section-title">Performance & Grades</h5>
                </div>
                <p class="text-muted">You do not have any published grades at the moment.</p>
            `;

            if (grades?.success === false) {
                notify(grades.message || "Grades could not be loaded.", "error");
            }

            return;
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
        const assignment = appState.assignments.find(a => Number(a.id) === Number(assignmentId));

        if (!assignment) {
            notify("Assignment could not be found.", "error");
            return;
        }

        closeDayAssignmentsModal();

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
                            <div class="col-6"><div class="weight-box"><small class="text-muted d-block">Mechanics</small><strong>${assignment.weights.mechanics}%</strong></div></div>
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

            if (response && response.success !== false) {
                notify(isEdit ? "Submission updated successfully." : "Assignment submitted successfully.", "success");
                await fetchDashboard();
                appState.currentTab = "assignments";
                renderTab();
            } else {
                notify(response?.message || "Submission failed. Please try again.", "error");
                submitBtn.innerHTML = btnText;
                updateWordCount();
            }
        });
    }

    async function openGradeDetail(submissionId) {
        const detail = await apiFetch(`/grades/${submissionId}`);

        if (!detail || detail.success === false) {
            notify(detail?.message || "Grade detail could not be loaded.", "error");
            return;
        }

        if (navCardsContainer) navCardsContainer.style.display = "none";

        const aiData = parseAiFeedback(detail.feedback);
        const issues = aiData?.issues || [];
        const finalFeedback = aiData?.feedback || detail.feedback || "-";
        const highlightedSubmission = renderHighlightedEssay(detail.submissionText || "-", issues);
        const aiAnalysisHtml = renderStudentAiAnalysis(aiData);

        contentArea.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 class="fw-bold mb-1" style="color: var(--deep-blue);">
                        ${escapeHtml(detail.assignmentTitle ?? "-")}
                    </h4>

                    <span class="badge bg-light text-success">
                        <i class="bi bi-check-circle me-1"></i>
                        ${escapeHtml(detail.status ?? "Published")}
                    </span>
                </div>

                <button class="btn btn-light" id="backToGradesBtn">
                    <i class="bi bi-arrow-left me-2"></i>Back to Grades
                </button>
            </div>

            <div class="student-grade-detail-layout">
                <div class="student-grade-main-card">
                    <h6 class="req-label mb-3">Your Submission</h6>

                    <div class="student-submission-read highlighted-submission-read">
                        ${highlightedSubmission}
                    </div>
                </div>

                <div class="student-grade-side-card">
                    <div class="feedback-card text-center">
                        <h6 class="req-label mb-4 text-center">Instructor Evaluation</h6>

                        <div class="score-circle">
                            <span class="score-val">${detail.myScore ?? "-"}</span>
                            <span class="score-max">/ 100</span>
                        </div>

                        <div class="avg-badge">
                            Class Average: ${detail.classAverage ?? "-"}
                        </div>

                        <div class="text-start mt-3">
                            <span class="req-label">Instructor's Notes:</span>

                            <div class="feedback-text-box">
                                ${escapeHtml(finalFeedback)}
                            </div>
                        </div>

                        ${aiAnalysisHtml}
                    </div>
                </div>
            </div>    
        `;

        bindStudentIssueClicks();
        bindStudentTextIssueClicks();

        document.getElementById("backToGradesBtn").onclick = () => {
            appState.currentTab = "grades";
            renderTab();
        };
    }

    function parseAiFeedback(feedbackText) {
        if (!feedbackText) return null;

        try {
            const parsed = JSON.parse(feedbackText);

            if (
                typeof parsed === "object" &&
                parsed !== null &&
                (
                    Object.prototype.hasOwnProperty.call(parsed, "feedback") ||
                    Object.prototype.hasOwnProperty.call(parsed, "issues")
                )
            ) {
                return parsed;
            }

            return null;
        } catch {
            return null;
        }
    }

    function renderHighlightedEssay(text, issues) {
        if (!text) return "";

        if (!issues || !Array.isArray(issues) || issues.length === 0) {
            return escapeHtml(text).replace(/\n/g, "<br>");
        }

        let result = "";
        let currentIndex = 0;

        const validIssues = issues
        .filter(issue => issue?.text && text.includes(issue.text))
        .map((issue, index) => ({
            ...issue,
            index: index + 1,
            start: text.indexOf(issue.text)
        }))
        .sort((a, b) => a.start - b.start);

        validIssues.forEach(issue => {
            if (issue.start < currentIndex) return;

            result += escapeHtml(text.substring(currentIndex, issue.start));

            result += `<span id="student-issue-${issue.index}" class="student-ai-issue-highlight clickable-issue-highlight" data-issue-index="${issue.index}">${escapeHtml(issue.text)}</span>`;

            currentIndex = issue.start + issue.text.length;
        });

        result += escapeHtml(text.substring(currentIndex));

        return result.replace(/\n/g, "<br>");
    }

    function renderStudentAiAnalysis(aiData) {
        if (!aiData?.issues?.length) return "";

        return `
            <div class="student-ai-analysis-box text-start">
                <div class="student-ai-analysis-title">
                    AI Writing Analysis
                </div>

                <div class="student-ai-analysis-list">
                    ${aiData.issues.map((issue, index) => `
                        <div id="student-ai-card-${index + 1}"
                          class="student-ai-issue-item clickable-student-ai-issue" data-target-issue="${index + 1}">
                            <div class="student-ai-issue-heading">
                                <span class="student-ai-issue-index">${index + 1}</span>
                                <strong>${escapeHtml(issue.text || "")}</strong>
                            </div>

                            <div class="student-ai-issue-problem">
                                ${escapeHtml(issue.problem || "")}
                            </div>

                            <small class="student-ai-issue-suggestion">
                                Suggestion: ${escapeHtml(issue.suggestion || "")}
                            </small>
                        </div>
                    `).join("")}
                </div>
            </div>
        `;
    }

    function bindStudentIssueClicks() {
        document.querySelectorAll(".clickable-student-ai-issue").forEach(item => {
               item.onclick = () => {
                  scrollToStudentIssue(item.dataset.targetIssue);
                };
        });
    }

    function scrollToStudentIssue(issueIndex) {
        const target = document.getElementById(`student-issue-${issueIndex}`);

        if (!target) return;

        target.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        target.classList.add("issue-pulse");

        setTimeout(() => {
            target.classList.remove("issue-pulse");
        }, 3000);
    }

    function escapeHtml(text) {
        if (!text) return "";

        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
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
                    if (successMsg) {
                        successMsg.classList.remove("d-none", "alert-success");
                        successMsg.classList.add("alert-warning");
                        successMsg.innerText = result.message || "Password change failed.";
                    }

                    notify(result.message || "Password change failed.", "error");
                    return;
                }

                if (successMsg) {
                    successMsg.classList.remove("d-none", "alert-warning");
                    successMsg.classList.add("alert-success");
                    successMsg.innerText = result.message || "Password changed successfully.";
                }

                notify(result.message || "Password changed successfully.", "success");

                securityForm.reset();
                validatePassword();

                setTimeout(() => {
                    successMsg?.classList.add("d-none");
                }, 4000);

            } catch (error) {
                if (successMsg) {
                    successMsg.classList.remove("d-none", "alert-success");
                    successMsg.classList.add("alert-warning");
                    successMsg.innerText = error.message || "Password change failed.";
                }

                notify(error.message || "Password change failed.", "error");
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

    function setupStudentCalendarEvents() {
        const prevBtn = document.getElementById("studentPrevMonth");
        const nextBtn = document.getElementById("studentNextMonth");

        if (prevBtn) {
            prevBtn.onclick = () => {
                studentCalendarDate.setMonth(studentCalendarDate.getMonth() - 1);
                renderStudentCalendar();
            };
        }

        if (nextBtn) {
            nextBtn.onclick = () => {
                studentCalendarDate.setMonth(studentCalendarDate.getMonth() + 1);
                renderStudentCalendar();
            };
        }
    }

    function getAssignmentsForDay(year, month, day) {
        return appState.calendarAssignments.filter(a => {
            if (!a.deadline) return false;

            const deadlineDate = new Date(a.deadline);

            if (isNaN(deadlineDate)) return false;

            return deadlineDate.getFullYear() === year &&
                deadlineDate.getMonth() === month &&
                deadlineDate.getDate() === day;
        });
    }

    function renderStudentCalendar() {
        const calendar = document.getElementById("studentCalendar");
        const monthYear = document.getElementById("studentMonthYear");

        if (!calendar || !monthYear) return;

        setupStudentCalendarEvents();

        calendar.innerHTML = "";

        const year = studentCalendarDate.getFullYear();
        const month = studentCalendarDate.getMonth();

        monthYear.textContent = `${studentMonthNames[month]} ${year}`;

        const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

        dayNames.forEach(day => {
            const dayName = document.createElement("div");
            dayName.className = "student-calendar-day-name";
            dayName.textContent = day;
            calendar.appendChild(dayName);
        });

        const firstDayIndex = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < firstDayIndex; i++) {
            const emptyDay = document.createElement("div");
            emptyDay.className = "student-calendar-day empty";
            calendar.appendChild(emptyDay);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dayBox = document.createElement("div");
            dayBox.className = "student-calendar-day";

            const dayNumber = document.createElement("div");
            dayNumber.textContent = day;
            dayNumber.className = "student-calendar-day-number";
            dayBox.appendChild(dayNumber);

            const dayAssignments = getAssignmentsForDay(year, month, day);

            if (dayAssignments.length > 0) {
                dayBox.classList.add("has-assignment");

                const countBadge = document.createElement("div");
                countBadge.className = "calendar-assignment-count";
                countBadge.textContent = dayAssignments.length === 1
                    ? "1 assignment"
                    : `${dayAssignments.length} assignments`;

                dayBox.appendChild(countBadge);

                dayBox.onclick = () => {
                    openDayAssignmentsModal(year, month, day, dayAssignments);
                };
            }

            calendar.appendChild(dayBox);
        }
    }

    function openDayAssignmentsModal(year, month, day, dayAssignments) {
        const modal = document.getElementById("dayAssignmentsModal");
        const title = document.getElementById("dayAssignmentsTitle");
        const subtitle = document.getElementById("dayAssignmentsSubtitle");
        const list = document.getElementById("dayAssignmentsList");

        if (!modal || !title || !list) return;

        const formattedDate = `${studentMonthNames[month]} ${day}, ${year}`;

        title.textContent = formattedDate;

        if (subtitle) {
            subtitle.textContent = dayAssignments.length === 1
                ? "1 assignment is due on this day."
                : `${dayAssignments.length} assignments are due on this day.`;
        }

        if (!dayAssignments.length) {
            list.innerHTML = `
                <div class="no-day-assignment">
                    No assignments for this day.
                </div>
            `;
        } else {
            list.innerHTML = dayAssignments.map(a => {
                const assignmentId = a.assignmentId ?? a.id;
                const title = a.title ?? a.assignmentTitle ?? "Assignment";
                const deadline = a.deadline ?? "-";

                return `
                    <div class="day-assignment-item" data-id="${assignmentId}">
                        <strong>${title}</strong>
                        <span>Due: ${formatDate(deadline)}</span>
                        <small>Click to open</small>
                    </div>
                `;
            }).join("");
        }

        list.querySelectorAll(".day-assignment-item").forEach(item => {
            item.onclick = () => {
                const assignmentId = item.dataset.id;
                goToCalendarAssignment(assignmentId);
            };
        });

        modal.style.display = "flex";
    }

    function closeDayAssignmentsModal() {
        const modal = document.getElementById("dayAssignmentsModal");

        if (modal) {
            modal.style.display = "none";
        }
    }

    function goToCalendarAssignment(assignmentId) {
        const assignment = appState.assignments.find(x =>
            Number(x.assignmentId) === Number(assignmentId) ||
            Number(x.id) === Number(assignmentId)
        );

        if (!assignment) {
            notify("Assignment could not be found.", "error");
            return;
        }

        const isEdit = assignment.status === "Submitted";

        closeDayAssignmentsModal();

        appState.currentTab = "assignments";
        setActive("navAssignments");

        openEditor(assignment.id, isEdit);
    }

    function formatDate(dateValue) {
        if (!dateValue) return "-";

        const date = new Date(dateValue);

        if (isNaN(date)) return dateValue;

        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function bindStudentTextIssueClicks() {
        document.querySelectorAll(".clickable-issue-highlight").forEach(item => {
            item.onclick = () => {
                  scrollToStudentAiCard(item.dataset.issueIndex);
            };
        });
    }

    function scrollToStudentAiCard(issueIndex) {
        const target = document.getElementById(`student-ai-card-${issueIndex}`);

        if (!target) return;

        target.scrollIntoView({
           behavior: "smooth",
           block: "center"
        });

        target.classList.add("issue-pulse");

        setTimeout(() => {
            target.classList.remove("issue-pulse");
        }, 1200);
    }

    document.getElementById("closeDayAssignmentsModal")?.addEventListener("click", closeDayAssignmentsModal);

    document.getElementById("dayAssignmentsModal")?.addEventListener("click", e => {
        if (e.target.id === "dayAssignmentsModal") {
            closeDayAssignmentsModal();
        }
    });

    window.history.pushState({ page: appState.currentTab }, "", window.location.href);

window.addEventListener("popstate", () => {
    if (appState.currentTab !== "home") {
        appState.currentTab = "home";

        if (navCardsContainer) {
            navCardsContainer.style.display = "flex";
        }

        setActive("navHome");
        renderTab();

        window.history.pushState({ page: "home" }, "", window.location.href);
    }
});

    initApp();
});