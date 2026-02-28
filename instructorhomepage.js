const isLocalhost =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.protocol === "file:";

const DEV_MODE = isLocalhost; // Macbook M3'ünde yereldeyken true döner

console.log("DEV MODE:", DEV_MODE);

document.addEventListener("DOMContentLoaded", async function () {

    // ================= TAKVİM MANTIĞI =================
    const calendar = document.querySelector(".calendar");
    const monthYear = document.getElementById("monthYear");
    const prevBtn = document.getElementById("prevMonth");
    const nextBtn = document.getElementById("nextMonth");

    let currentDate = new Date();

    function renderCalendar() {
        if(!calendar) return; 

        const days = calendar.querySelectorAll(".day");
        days.forEach(day => day.remove());

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const monthNames = [
            "January","February","March","April",
            "May","June","July","August",
            "September","October","November","December"
        ];

        if(monthYear) monthYear.textContent = `${monthNames[month]} ${year}`;

        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 1; i <= daysInMonth; i++) {
            const day = document.createElement("div");
            day.classList.add("day");
            day.textContent = i;
            calendar.appendChild(day);
        }
    }

    prevBtn?.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextBtn?.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    renderCalendar();

<<<<<<< Updated upstream
    // ================= MODAL YÖNETİMİ =================
    const modals = {
        class: {
            btn: document.getElementById("openCreateClass"),
            modal: document.getElementById("createClassModal"),
            cancel: document.getElementById("cancelModal")
        },
        assignment: {
            btn: document.getElementById("openCreateAssignment"),
            modal: document.getElementById("createAssignmentModal"),
            cancel: document.getElementById("cancelAssignmentModal")
        },
        evaluation: {
            btn: document.getElementById("openEvaluationModal"),
            modal: document.getElementById("evaluationModal"),
            cancel: document.getElementById("cancelEvalModal")
        },
        update: {
            // Update butonları dinamik olduğu için açma işlemini HTML içindeki onclick hallediyor
            modal: document.getElementById("updateAssignmentModal")
        }
    });

    // Modal açma/kapama fonksiyonu (Garantili yöntem)
    function bindModalEvents(m) {
        m.btn?.addEventListener("click", () => { if(m.modal) m.modal.style.display = "flex"; });
        m.cancel?.addEventListener("click", () => { if(m.modal) m.modal.style.display = "none"; });
    }

    bindModalEvents(modals.class);
    bindModalEvents(modals.assignment);
    bindModalEvents(modals.evaluation);

    // Modal dışı tıklama kontrolü
    window.addEventListener("click", function (e) {
        if (e.target === modals.class.modal) modals.class.modal.style.display = "none";
        if (e.target === modals.assignment.modal) modals.assignment.modal.style.display = "none";
        if (e.target === modals.evaluation?.modal) modals.evaluation.modal.style.display = "none";
        if (e.target === modals.update.modal) modals.update.modal.style.display = "none";
    });

    // ================= GRADING WEIGHTS MANTIĞI =================

    // ================= CREATE CLASS MODAL =================
    const openClassBtn = document.getElementById("openCreateClass");
    const classModal = document.getElementById("createClassModal");
    const cancelClassBtn = document.getElementById("cancelModal");

    openClassBtn?.addEventListener("click", () => {
        if(classModal) classModal.style.display = "flex";
    });

    cancelClassBtn?.addEventListener("click", () => {
        classModal.style.display = "none";
    });

    // ================= EVALUATION MODAL =================
    const openEvalBtn = document.getElementById("openEvaluationModal");
    const evalModal = document.getElementById("evaluationModal");
    const cancelEvalBtn = document.getElementById("cancelEvalModal");

    // Start Grading butonuna basınca değerlendirme penceresi açılsın
    if (openEvalBtn) {
        openEvalBtn.addEventListener("click", () => {
            evalModal.style.display = "flex";
        });
    }

    // Cancel butonuna basınca pencere kapansın
    if (cancelEvalBtn) {
        cancelEvalBtn.addEventListener("click", () => {
            evalModal.style.display = "none";
        });
    }

    // Modalın dışına (gri alana) tıklayınca da kapansın istersen şu kısmı da ekle:
    window.addEventListener("click", (e) => {
        if (e.target === evalModal) {
            evalModal.style.display = "none";
        }
    };

    // Modal Fonksiyonlarını Tanımla
    function setupModal(modalObj) {
        modalObj.btn?.addEventListener("click", (e) => {
            // Eğer butonda bir href varsa (Start Grading gibi) ve biz modal istiyorsak preventDefault gerekebilir.
            // Ama biz hem link hem modal istiyorsak burayı projenin akışına göre yönetebilirsin.
            modalObj.modal.style.display = "flex";
        });

        modalObj.cancel?.addEventListener("click", () => {
            modalObj.modal.style.display = "none";
        });
    }

    // Modalları Kur
    setupModal(modals.class);
    setupModal(modals.assignment);
    setupModal(modals.evaluation);

    // Dışarı tıklayınca kapatma (Global)
    window.addEventListener("click", (e) => {
        if (e.target === modals.class.modal) modals.class.modal.style.display = "none";
        if (e.target === modals.assignment.modal) modals.assignment.modal.style.display = "none";
        if (e.target === modals.evaluation.modal) modals.evaluation.modal.style.display = "none";
    });

    // ================= CREATE ASSIGNMENT MODAL =================
    const openAssignmentBtn = document.getElementById("openCreateAssignment");
    const assignmentModal = document.getElementById("createAssignmentModal");
    const cancelAssignmentBtn = document.getElementById("cancelAssignmentModal");

    openAssignmentBtn?.addEventListener("click", () => {
        if(assignmentModal) assignmentModal.style.display = "flex";
    });

    cancelAssignmentBtn?.addEventListener("click", () => {
        if(assignmentModal) assignmentModal.style.display = "none";
    });

    // ================= MODAL DIŞI TIKLAMA KONTROLÜ =================
    window.addEventListener("click", function (e) {
        if (e.target === classModal) {
            classModal.style.display = "none";
        }
        if (e.target === assignmentModal) {
            assignmentModal.style.display = "none";
        }
        const updateModal = document.getElementById("updateAssignmentModal");
        if (e.target === updateModal) {
            updateModal.style.display = "none";
        }
    });

    // --- GRADING WEIGHTS (YÜZDE KONTROLÜ) MANTIĞI ---
>>>>>>> Stashed changes
    const weightGrammar = document.getElementById("weightGrammar");
    const weightVocab = document.getElementById("weightVocab");
    const weightOrg = document.getElementById("weightOrg");
    const weightContent = document.getElementById("weightContent");
    const weightTotalDisplay = document.getElementById("weightTotalDisplay");
    const weightErrorMessage = document.getElementById("weightErrorMessage");
    const saveAssignmentBtn = document.getElementById("saveAssignmentBtn");

    function calculateTotalWeight() {
        const g = parseInt(weightGrammar.value) || 0;
        const v = parseInt(weightVocab.value) || 0;
        const o = parseInt(weightOrg.value) || 0;
        const c = parseInt(weightContent.value) || 0;
        const total = g + v + o + c;

        if(weightTotalDisplay) weightTotalDisplay.textContent = `Total: ${total}%`;

        if (total === 100) {
            if(weightTotalDisplay) weightTotalDisplay.style.color = "#1A1F51"; 
            if(weightErrorMessage) weightErrorMessage.style.display = "none"; 
<<<<<<< Updated upstream
=======
            
>>>>>>> Stashed changes
            if(saveAssignmentBtn) {
                saveAssignmentBtn.disabled = false;
                saveAssignmentBtn.style.opacity = "1";
                saveAssignmentBtn.style.cursor = "pointer";
            }
        } else {
            if(weightTotalDisplay) weightTotalDisplay.style.color = "red"; 
            if(weightErrorMessage) weightErrorMessage.style.display = "block"; 
<<<<<<< Updated upstream
=======
            
>>>>>>> Stashed changes
            if(saveAssignmentBtn) {
                saveAssignmentBtn.disabled = true;
                saveAssignmentBtn.style.opacity = "0.5";
                saveAssignmentBtn.style.cursor = "not-allowed";
            }
        }
    }

<<<<<<< Updated upstream
    [weightGrammar, weightVocab, weightOrg, weightContent].forEach(el => {
        el?.addEventListener("input", calculateTotalWeight);
    });

    // ================= AUTH + DATA LOAD (ENDPOINTS) =================
=======
    if (weightGrammar) {
        weightGrammar.addEventListener("input", calculateTotalWeight);
        weightVocab.addEventListener("input", calculateTotalWeight);
        weightOrg.addEventListener("input", calculateTotalWeight);
        weightContent.addEventListener("input", calculateTotalWeight);
    }

    // ================= AUTH + DATA LOAD =================
>>>>>>> Stashed changes
    const token = localStorage.getItem("token");

    if (!token && !DEV_MODE) {
        alert("Oturum bulunamadı, lütfen giriş yapın.");
        window.location.href = "login.html";
        return;
    }

    if (DEV_MODE) {
        console.log("DEV ortamı — backend çağrısı yapılmadı");
        renderDashboard({ fullName: "Dev Instructor" });
        return;
    }

<<<<<<< Updated upstream
    await fetchInstructorData(token);
});

// ================= 5. API VE RENDER FONKSİYONLARI =================
async function fetchInstructorData(token) {
    try {
        const response = await fetch("https://localhost:7007/api/teacher/teacher%20home%20page", {
            method: "GET",
            headers: { 
                "Authorization": "Bearer " + token, 
                "Content-Type": "application/json" 
            }
        });

        if (response.status === 401) {
=======
    await fetchHomePageData(token);
});

// ================= API VE RENDER FONKSİYONLARI =================

async function fetchHomePageData(token) {
    try {
        const dashResponse = await fetch("https://localhost:7007/api/teacher/dashboard", {
            method: "GET",
            headers: { 
                "Authorization": "Bearer " + token, 
                "Content-Type": "application/json" 
            }
        });
        
        if (dashResponse.status === 401) {
            alert("Oturum süresi dolmuş.");
>>>>>>> Stashed changes
            window.location.href = "login.html";
            return;
        }

<<<<<<< Updated upstream
        if (!response.ok) throw new Error("Veri çekilemedi.");
        const data = await response.json();
        renderDashboard(data);
=======
        if (dashResponse.ok) {
            const dashData = await dashResponse.json();
            renderDashboard(dashData);
        }

        const classesResponse = await fetch("https://localhost:7007/api/teacher/classes", {
            method: "GET",
            headers: { 
                "Authorization": "Bearer " + token, 
                "Content-Type": "application/json" 
            }
        });

        if (classesResponse.ok) {
            const classesData = await classesResponse.json();
            renderClasses(classesData);
        }
>>>>>>> Stashed changes

    } catch (error) {
        console.error("API Bağlantı Hatası:", error);
    }
}

function renderDashboard(data) {
    const sidebar = document.querySelector(".sidebar");

    if (data.fullName) {
        console.log("Hoş geldin, " + data.fullName);
        // İleride UI'da bir yere isim yazdırmak istersen burayı doldurabilirsin
    }
    // Burada gelen data ile HTML'i manipüle eden kodların devam edebilir
}
=======
    console.log("Dashboard Verileri Geldi:", data);
}

function renderClasses(classesList) {
    console.log("Sınıflar Geldi:", classesList);
}
>>>>>>> Stashed changes
const isLocalhost =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.protocol === "file:";

const DEV_MODE = isLocalhost; // Macbook M3'ünde yereldeyken true döner

console.log("DEV MODE:", DEV_MODE);

document.addEventListener("DOMContentLoaded", async function () {

    // ================= TAKVİM MANTIĞI =================
    const calendar = document.querySelector(".calendar");
    const monthYear = document.getElementById("monthYear");
    const prevBtn = document.getElementById("prevMonth");
    const nextBtn = document.getElementById("nextMonth");

    let currentDate = new Date();

    function renderCalendar() {
        if(!calendar) return; 

        const days = calendar.querySelectorAll(".day");
        days.forEach(day => day.remove());

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const monthNames = [
            "January","February","March","April",
            "May","June","July","August",
            "September","October","November","December"
        ];

        if(monthYear) monthYear.textContent = `${monthNames[month]} ${year}`;

        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 1; i <= daysInMonth; i++) {
            const day = document.createElement("div");
            day.classList.add("day");
            day.textContent = i;
            calendar.appendChild(day);
        }
    }

    prevBtn?.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextBtn?.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    renderCalendar();

    // ================= MODAL YÖNETİMİ =================
    const classModal = document.getElementById("createClassModal");
    const assignmentModal = document.getElementById("createAssignmentModal");
    const updateModal = document.getElementById("updateAssignmentModal");

    // Modal Açma
    document.getElementById("openCreateClass")?.addEventListener("click", () => {
        if(classModal) classModal.style.display = "flex";
    });

    document.getElementById("openCreateAssignment")?.addEventListener("click", () => {
        if(assignmentModal) assignmentModal.style.display = "flex";
    });

    // Modal Kapatma
    document.getElementById("cancelModal")?.addEventListener("click", () => {
        if(classModal) classModal.style.display = "none";
    });

    document.getElementById("cancelAssignmentModal")?.addEventListener("click", () => {
        if(assignmentModal) assignmentModal.style.display = "none";
    });

    // Dışarı tıklayınca kapatma
    window.addEventListener("click", function (e) {
        if (e.target === classModal) classModal.style.display = "none";
        if (e.target === assignmentModal) assignmentModal.style.display = "none";
        if (e.target === updateModal) updateModal.style.display = "none";
    });

    // --- GRADING WEIGHTS (YÜZDE KONTROLÜ) MANTIĞI ---
    const weightGrammar = document.getElementById("weightGrammar");
    const weightVocab = document.getElementById("weightVocab");
    const weightOrg = document.getElementById("weightOrg");
    const weightContent = document.getElementById("weightContent");
    const weightTotalDisplay = document.getElementById("weightTotalDisplay");
    const weightErrorMessage = document.getElementById("weightErrorMessage");
    const saveAssignmentBtn = document.getElementById("saveAssignmentBtn");

    function calculateTotalWeight() {
        if (!weightGrammar) return;
        const g = parseInt(weightGrammar.value) || 0;
        const v = parseInt(weightVocab.value) || 0;
        const o = parseInt(weightOrg.value) || 0;
        const c = parseInt(weightContent.value) || 0;
        const total = g + v + o + c;

        if(weightTotalDisplay) weightTotalDisplay.textContent = `Total: ${total}%`;

        if (total === 100) {
            if(weightTotalDisplay) weightTotalDisplay.style.color = "#1A1F51"; 
            if(weightErrorMessage) weightErrorMessage.style.display = "none"; 
            
            if(saveAssignmentBtn) {
                saveAssignmentBtn.disabled = false;
                saveAssignmentBtn.style.opacity = "1";
                saveAssignmentBtn.style.cursor = "pointer";
            }
        } else {
            if(weightTotalDisplay) weightTotalDisplay.style.color = "red"; 
            if(weightErrorMessage) weightErrorMessage.style.display = "block"; 
            
            if(saveAssignmentBtn) {
                saveAssignmentBtn.disabled = true;
                saveAssignmentBtn.style.opacity = "0.5";
                saveAssignmentBtn.style.cursor = "not-allowed";
            }
        }
    }

    if (weightGrammar) {
        [weightGrammar, weightVocab, weightOrg, weightContent].forEach(el => {
            el.addEventListener("input", calculateTotalWeight);
        });
    }

    // ================= AUTH + DATA LOAD =================
    const token = localStorage.getItem("token");

    if (!token && !DEV_MODE) {
        alert("Oturum bulunamadı, lütfen giriş yapın.");
        window.location.href = "login.html";
        return;
    }

    if (DEV_MODE) {
        console.log("DEV ortamı — backend çağrısı yapılmadı");
        renderDashboard({ fullName: "Dev Instructor" });
        return;
    }

    await fetchHomePageData(token);
});

// ================= API VE RENDER FONKSİYONLARI =================

async function fetchHomePageData(token) {
    try {
        // Dashboard Verileri (Active & Completed Assignments)
        const dashResponse = await fetch("https://localhost:7007/api/teacher/dashboard", {
            method: "GET",
            headers: { 
                "Authorization": "Bearer " + token, 
                "Content-Type": "application/json" 
            }
        });
        
        if (dashResponse.status === 401) {
            alert("Oturum süresi dolmuş.");
            window.location.href = "login.html";
            return;
        }

        if (dashResponse.ok) {
            const dashData = await dashResponse.json();
            renderDashboard(dashData);
        }

        // Sınıf Verileri (Sol Menü)
        const classesResponse = await fetch("https://localhost:7007/api/teacher/classes", {
            method: "GET",
            headers: { 
                "Authorization": "Bearer " + token, 
                "Content-Type": "application/json" 
            }
        });

        if (classesResponse.ok) {
            const classesData = await classesResponse.json();
            renderClasses(classesData);
        }

    } catch (error) {
        console.error("API Bağlantı Hatası:", error);
    }
}

function renderDashboard(data) {
    console.log("Dashboard Verileri Geldi:", data);
    if (data.fullName) {
        console.log("Hoş geldin, " + data.fullName);
        // İleride UI'da bir yere isim yazdırmak istersen burayı doldurabilirsin
    }
}

function renderClasses(classesList) {
    console.log("Sınıflar Geldi:", classesList);
}