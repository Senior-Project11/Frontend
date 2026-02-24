document.addEventListener("DOMContentLoaded", function () {

    /* takvimin butonlarının vs calismasi icin ve 2027,2028 gozukmesi icin */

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
            "January", "February", "March", "April",
            "May", "June", "July", "August",
            "September", "October", "November", "December"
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

    prevBtn.addEventListener("click", function () {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextBtn.addEventListener("click", function () {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    renderCalendar();


    /* class modal icin yani classtaki create e basildiginda pencere acilmasi icin */

    const openBtn = document.getElementById("openCreateClass");
    const modal = document.getElementById("createClassModal");
    const cancelBtn = document.getElementById("cancelModal");

    // create butonuna bastigimda modal acilmasi icin
    openBtn.addEventListener("click", function () {
        modal.style.display = "flex";
    });

    // cancel butonuna basildiginda overlay kalkar ve ana sayfada istedigim islem yapilir
    cancelBtn.addEventListener("click", function () {
        modal.style.display = "none";
    });

    // overlay kısmına tıklayınca kapanmasi icin fonksiyon
    window.addEventListener("click", function (e) {
        if (e.target === modal) {
            modal.style.display = "none";
        }
    });

});

/*create new assignment icin butonların falan fonksiyonu */

const openAssignmentBtn = document.getElementById("openCreateAssignment");
const assignmentModal = document.getElementById("createAssignmentModal");
const cancelAssignmentBtn = document.getElementById("cancelAssignmentModal");

// create e tıklatinca pencerenin acilmasi icin
openAssignmentBtn.addEventListener("click", function () {
    assignmentModal.style.display = "flex";
});

// cancela tiklayinca klapanmasi icin
cancelAssignmentBtn.addEventListener("click", function () {
    assignmentModal.style.display = "none";
});

// overlay alanina tiklayinca da kapanmasi icin
window.addEventListener("click", function (e) {
    if (e.target === assignmentModal) {
        assignmentModal.style.display = "none";
    }
});

const openEvalBtn = document.getElementById("openEvaluationModal");
const evalModal = document.getElementById("evaluationModal");
const cancelEvalBtn = document.getElementById("cancelEvalModal");

// Start Grading butonuna tiklayinca evaluation penceresi acilsin
if(openEvalBtn) {
    openEvalBtn.addEventListener("click", function () {
        evalModal.style.display = "flex";
    });
}

// Cancel butonuna basinca kapansin
if(cancelEvalBtn) {
    cancelEvalBtn.addEventListener("click", function () {
        evalModal.style.display = "none";
    });
}

// Modal disina (overlay alanina) tiklayinca kapansin
window.addEventListener("click", function (e) {
    if (e.target === evalModal) {
        evalModal.style.display = "none";
    }
});

// Sayfa yüklendiğinde çalışacak ana fonksiyon
document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");

    // 1. Güvenlik Kontrolü
    if (!token) {
        alert("Oturum bulunamadı, lütfen giriş yapın.");
        window.location.href = "login.html";
        return;
    }

    // 2. Veri Çekme Başlat
    await fetchInstructorData(token);
});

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
            alert("Oturum süresi dolmuş.");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) throw new Error("Veri çekilemedi.");

        const data = await response.json();
        console.log("Backend Verisi:", data);


        renderDashboard(data);

    } catch (error) {
        console.error("Hata:", error);
    }
}

function renderDashboard(data) {

    const sidebar = document.querySelector(".sidebar");




    if(data.fullName) {

        console.log("Hoş geldin, " + data.fullName);
    }
}