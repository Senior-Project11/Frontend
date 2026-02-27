const isLocalhost =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.protocol === "file:";

const DEV_MODE = isLocalhost;

console.log("DEV MODE:", DEV_MODE);

document.addEventListener("DOMContentLoaded", async function () {

    // ================= TAKVİM MANTIĞI =================
    const calendar = document.querySelector(".calendar");
    const monthYear = document.getElementById("monthYear");
    const prevBtn = document.getElementById("prevMonth");
    const nextBtn = document.getElementById("nextMonth");

    let currentDate = new Date();

    function renderCalendar() {
        const days = calendar.querySelectorAll(".day");
        days.forEach(day => day.remove());

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const monthNames = [
            "January","February","March","April",
            "May","June","July","August",
            "September","October","November","December"
        ];

        monthYear.textContent = `${monthNames[month]} ${year}`;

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

    // ================= CREATE CLASS MODAL =================
    const openClassBtn = document.getElementById("openCreateClass");
    const classModal = document.getElementById("createClassModal");
    const cancelClassBtn = document.getElementById("cancelModal");

    openClassBtn?.addEventListener("click", () => {
        classModal.style.display = "flex";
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
        assignmentModal.style.display = "flex";
    });

    cancelAssignmentBtn?.addEventListener("click", () => {
        assignmentModal.style.display = "none";
        // Kapatıldığında inputları sıfırlamak istersen buraya kod eklenebilir
    });

    // --- GRADING WEIGHTS (YÜZDE KONTROLÜ) MANTIĞI ---
    const weightGrammar = document.getElementById("weightGrammar");
    const weightVocab = document.getElementById("weightVocab");
    const weightOrg = document.getElementById("weightOrg");
    const weightContent = document.getElementById("weightContent");
    
    const weightTotalDisplay = document.getElementById("weightTotalDisplay");
    const weightErrorMessage = document.getElementById("weightErrorMessage");
    const saveAssignmentBtn = document.getElementById("saveAssignmentBtn");

    // Toplamı hesaplayan fonksiyon
    function calculateTotalWeight() {
        // Inputların içindeki değerleri sayıya çevir, boşsa 0 say
        const g = parseInt(weightGrammar.value) || 0;
        const v = parseInt(weightVocab.value) || 0;
        const o = parseInt(weightOrg.value) || 0;
        const c = parseInt(weightContent.value) || 0;

        const total = g + v + o + c;

        // Ekrana anlık toplamı yazdır
        weightTotalDisplay.textContent = `Total: ${total}%`;

        // Eğer toplam tam 100 ise
        if (total === 100) {
            weightTotalDisplay.style.color = "#1A1F51"; // Normal lacivert renk
            weightErrorMessage.style.display = "none"; // Hatayı gizle
            
            // Kaydet butonunu aktif et
            saveAssignmentBtn.disabled = false;
            saveAssignmentBtn.style.opacity = "1";
            saveAssignmentBtn.style.cursor = "pointer";
        } else {
            // Eğer toplam 100 değilse
            weightTotalDisplay.style.color = "red"; // Sayacı kırmızı yap
            weightErrorMessage.style.display = "block"; // Hatayı göster
            
            // Kaydet butonunu pasif yap (kitle)
            saveAssignmentBtn.disabled = true;
            saveAssignmentBtn.style.opacity = "0.5";
            saveAssignmentBtn.style.cursor = "not-allowed";
        }
    }

    // Inputlara her sayı girildiğinde hesaplama fonksiyonunu çalıştır
    if (weightGrammar) {
        weightGrammar.addEventListener("input", calculateTotalWeight);
        weightVocab.addEventListener("input", calculateTotalWeight);
        weightOrg.addEventListener("input", calculateTotalWeight);
        weightContent.addEventListener("input", calculateTotalWeight);
    }

    // ================= MODAL DIŞI TIKLAMA KONTROLÜ =================
    window.addEventListener("click", function (e) {
        if (e.target === classModal) {
            classModal.style.display = "none";
        }
        if (e.target === assignmentModal) {
            assignmentModal.style.display = "none";
        }
    });

    // ================= AUTH + DATA LOAD =================
    const token = localStorage.getItem("token");

    // Production güvenlik kontrolü
    if (!token && !DEV_MODE) {
        alert("Oturum bulunamadı, lütfen giriş yapın.");
        window.location.href = "login.html";
        return;
    }

    // Development ortamı → fake data
    if (DEV_MODE) {
        console.log("DEV ortamı — backend çağrısı yapılmadı");
        renderDashboard({
            fullName: "Dev Instructor"
        });
        return;
    }

    // Gerçek backend çağrısı
    await fetchInstructorData(token);
});

// ================= 5. API VE RENDER FONKSİYONLARI =================
async function fetchInstructorData(token) {
    try {
        const response = await fetch(
            "https://localhost:7007/api/teacher/teacher%20home%20page",
            {
                method: "GET",
                headers: {
                    "Authorization": "Bearer " + token,
                    "Content-Type": "application/json"
                }
            }
        );

        if (response.status === 401) {
            alert("Oturum süresi dolmuş.");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok)
            throw new Error("Veri çekilemedi.");

        const data = await response.json();
        console.log("Backend Verisi:", data);

        renderDashboard(data);

    } catch (error) {
        console.error("Hata:", error);
    }
}

function renderDashboard(data) {
    const sidebar = document.querySelector(".sidebar");

    if (data.fullName) {
        console.log("Hoş geldin, " + data.fullName);
        // İleride UI'da bir yere isim yazdırmak istersen burayı doldurabilirsin
    }
}