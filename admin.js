// ==================================================
// CWK RiskMap - ADMIN
// ==================================================

const SUPABASE_URL = "https://nbaldfateusfajfjfgqh.supabase.co";

const SUPABASE_KEY = "sb_publishable_klf5ov8nyCIo_Ke_hUfeag_m3sQBkG2";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ==================================================
// ELEMENTS
// ==================================================

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const reportsContainer = document.getElementById("reportsContainer");
const loadingMessage = document.getElementById("loadingMessage");

const statusFilter = document.getElementById("statusFilter");
const refreshButton = document.getElementById("refreshButton");

const totalCount = document.getElementById("totalCount");
const pendingCount = document.getElementById("pendingCount");
const approvedCount = document.getElementById("approvedCount");
const rejectedCount = document.getElementById("rejectedCount");

let reports = [];


// ==================================================
// ป้องกันข้อความจากผู้ใช้ทำลาย HTML
// ==================================================

function escapeHTML(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


// ==================================================
// LOGIN
// ==================================================

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    loginMessage.textContent = "กำลังเข้าสู่ระบบ...";
    loginMessage.style.color = "#64748b";

    const email =
        document.getElementById("adminEmail").value.trim();

    const password =
        document.getElementById("adminPassword").value;


    const { data, error } =
        await supabaseClient.auth.signInWithPassword({
            email,
            password
        });


   if (error) {

    console.error("Login error:", error);

    loginMessage.textContent =
        "❌ " + error.message;

    loginMessage.style.color = "#dc2626";

    return;
}


    // เช็กว่าบัญชีนี้อยู่ใน admin_users จริงหรือไม่

    const { data: adminData, error: adminError } =
        await supabaseClient
            .from("admin_users")
            .select("user_id")
            .eq("user_id", data.user.id)
            .maybeSingle();


    if (adminError || !adminData) {

        await supabaseClient.auth.signOut();

        loginMessage.textContent =
            "❌ บัญชีนี้ไม่มีสิทธิ์ Admin";

        loginMessage.style.color = "#dc2626";

        return;
    }


    showDashboard();
});


// ==================================================
// เปิด Dashboard
// ==================================================

async function showDashboard() {

    loginSection.style.display = "none";
    dashboardSection.style.display = "block";

    document.getElementById("logoutButton").style.display = "block";

    await loadReports();
    await loadSurveyResults();
    subscribeToNewReports();
}


// ==================================================
// โหลดรายการจาก Supabase
// ==================================================

async function loadReports() {

    loadingMessage.style.display = "block";
    reportsContainer.innerHTML = "";


    const { data, error } =
        await supabaseClient
            .from("risk_reports")
            .select("*")
            .order("created_at", {
                ascending: false
            });


    loadingMessage.style.display = "none";


    if (error) {

        reportsContainer.innerHTML = `
            <div class="empty-message">
                ❌ โหลดข้อมูลไม่สำเร็จ
                <br>
                ${escapeHTML(error.message)}
            </div>
        `;

        return;
    }


    reports = data || [];

    updateSummary();
    renderReports();
}

// ==================================================
// ===== โหลดผลแบบประเมิน =====
// ==================================================

async function loadSurveyResults() {

    const { data, error } = await supabaseClient
        .from("surveys")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        return;
    }

    const surveys = data || [];

    document.getElementById("surveyTotal").textContent =
        surveys.length;

    if (surveys.length === 0) {
        document.getElementById("surveyAverage").textContent =
            "0.00";

        return;
    }

    let totalScore = 0;

    surveys.forEach((survey) => {
        totalScore +=
            survey.q1 +
            survey.q2 +
            survey.q3 +
            survey.q4 +
            survey.q5;
    });

    const average =
        totalScore / (surveys.length * 5);

    document.getElementById("surveyAverage").textContent =
        average.toFixed(2);
    const questionAverages = [1, 2, 3, 4, 5].map((q) => {

    const total = surveys.reduce(
        (sum, survey) => sum + survey[`q${q}`],
        0
    );

    return (total / surveys.length).toFixed(2);
});

document.getElementById("surveyQuestionAverages").innerHTML = `
    <div class="survey-question-list">

        <div>
            <span>ข้อ 1</span>
            <strong>${questionAverages[0]} / 5</strong>
        </div>

        <div>
            <span>ข้อ 2</span>
            <strong>${questionAverages[1]} / 5</strong>
        </div>

        <div>
            <span>ข้อ 3</span>
            <strong>${questionAverages[2]} / 5</strong>
        </div>

        <div>
            <span>ข้อ 4</span>
            <strong>${questionAverages[3]} / 5</strong>
        </div>

        <div>
            <span>ข้อ 5</span>
            <strong>${questionAverages[4]} / 5</strong>
        </div>

    </div>
`;

const suggestions = surveys.filter(
    survey =>
        survey.suggestion &&
        survey.suggestion.trim() !== ""
);

const suggestionsContainer =
    document.getElementById("surveySuggestions");

if (suggestions.length === 0) {

    suggestionsContainer.innerHTML =
        "ยังไม่มีข้อเสนอแนะ";

} else {

    suggestionsContainer.innerHTML =
        suggestions.map((survey) => `
            <div class="survey-suggestion-item">
                💬 ${escapeHTML(survey.suggestion)}
            </div>
        `).join("");
}

}

// ==================================================
// ตัวเลขด้านบน
// ==================================================

function updateSummary() {

    totalCount.textContent =
        reports.length;


    pendingCount.textContent =
        reports.filter(
            report =>
                report.status === "รอตรวจสอบ"
        ).length;


    approvedCount.textContent =
        reports.filter(
            report =>
                report.status === "อนุมัติ"
        ).length;


    rejectedCount.textContent =
        reports.filter(
            report =>
                report.status === "ปฏิเสธ"
        ).length;
        const resolvedCount =
    document.getElementById("resolvedCount");

resolvedCount.textContent =
    reports.filter(
        report =>
            report.status === "แก้ไขแล้ว"
    ).length;
        const newReports = reports.filter(
    report => report.status === "รอตรวจสอบ"
).length;

const newReportAlert =
    document.getElementById("newReportAlert");

const newReportCount =
    document.getElementById("newReportCount");

newReportCount.textContent = newReports;

if (newReports > 0) {
    newReportAlert.style.display = "block";
} else {
    newReportAlert.style.display = "none";
}
}


// ==================================================
// แสดงรายการ
// ==================================================

function renderReports() {

    const filterValue =
        statusFilter.value;


    let filteredReports = reports;


    if (filterValue !== "all") {

        filteredReports =
            reports.filter(
                report =>
                    report.status === filterValue
            );
    }


    if (filteredReports.length === 0) {

        reportsContainer.innerHTML = `
            <div class="empty-message">
                ยังไม่มีรายการในหมวดนี้
            </div>
        `;

        return;
    }


    reportsContainer.innerHTML =
        filteredReports
            .map(report => {

                let statusClass = "status-pending";

                if (report.status === "อนุมัติ") {
                    statusClass = "status-approved";
                }

                if (report.status === "ปฏิเสธ") {
                    statusClass = "status-rejected";
                }


                const date =
                    report.created_at
                        ? new Date(
                            report.created_at
                        ).toLocaleString("th-TH")
                        : "-";


                return `
                    <article
                        class="report-card"
                        data-id="${report.id}"
                    >

                        <div class="report-top">

                            <div>
                                <h3>
                                    ${escapeHTML(report.location)}
                                </h3>

                                <small>
                                    ${escapeHTML(date)}
                                </small>
                            </div>

                            <span
                                class="status ${statusClass}"
                            >
                                ${escapeHTML(report.status)}
                            </span>

                        </div>


                        <div class="report-info">

                            <p>
                                <strong>ผู้แจ้ง:</strong>
                                ${escapeHTML(report.name || "ไม่ระบุชื่อ")}
                            </p>

                            <p>
                                <strong>ประเภท:</strong>
                                ${escapeHTML(report.type)}
                            </p>

                            <p>
                                <strong>ระดับ:</strong>
                                ${escapeHTML(report.level)}
                            </p>

                            <p>
                                <strong>รหัสรายการ:</strong>
                                #${escapeHTML(report.id)}
                            </p>

                        </div>


                        <div class="report-description">

                            <strong>
                                รายละเอียด
                            </strong>

                            <p>
                                ${escapeHTML(report.details)}
                            </p>

                        </div>


                        <div class="report-actions">

${report.image_url ? `
    <div class="report-image-wrap">
        <img
            src="${escapeHTML(report.image_url)}"
            alt="รูปจุดเสี่ยง"
        >
    </div>
` : ""}

                            <button
                                class="approve-btn"
                                data-action="approve"
                            >
                                ✅ อนุมัติ
                            </button>
                            <button
    class="resolved-btn"
    data-action="resolved"
>
    🛠️ แก้ไขแล้ว
</button>

                            <button
                                class="reject-btn"
                                data-action="reject"
                            >
                                ❌ ปฏิเสธ
                            </button>

                            <button
                                class="delete-btn"
                                data-action="delete"
                            >
                                🗑️ ลบ
                            </button>

                        </div>

                    </article>
                `;

            })
            .join("");
}


// ==================================================
// คลิกปุ่มในการ์ด
// ==================================================

// ==================================================
// ===== ปุ่มจัดการรายการ =====
// ==================================================
// ==================================================
// ===== กล่องยืนยันแบบสวย =====
// ==================================================

const confirmModal =
    document.getElementById("confirmModal");

const confirmIcon =
    document.getElementById("confirmIcon");

const confirmTitle =
    document.getElementById("confirmTitle");

const confirmText =
    document.getElementById("confirmText");

const cancelConfirm =
    document.getElementById("cancelConfirm");

const confirmAction =
    document.getElementById("confirmAction");


function showConfirmModal(
    icon,
    title,
    message,
    buttonText = "ยืนยัน"
) {

    return new Promise((resolve) => {

        confirmIcon.textContent = icon;
        confirmTitle.textContent = title;
        confirmText.textContent = message;
        confirmAction.textContent = buttonText;
        confirmAction.classList.remove("danger");

if (buttonText === "ลบรายการ") {
    confirmAction.classList.add("danger");
}

        confirmModal.classList.add("show");


        confirmAction.onclick = () => {
            confirmModal.classList.remove("show");
            resolve(true);
        };


        cancelConfirm.onclick = () => {
            confirmModal.classList.remove("show");
            resolve(false);
        };

    });
}

reportsContainer.addEventListener("click", async function (event) {

    const button = event.target.closest("button");

    if (!button) return;

    const card = button.closest(".report-card");

    if (!card) return;

    const id = Number(card.dataset.id);

    const action = button.dataset.action;

    console.log("กดปุ่ม:", action, "ID:", id);


    // ===== อนุมัติ =====
    if (action === "approve") {

        const confirmed = await showConfirmModal(
    "✅",
    "ยืนยันการอนุมัติ",
    "ต้องการอนุมัติรายการแจ้งจุดเสี่ยงนี้หรือไม่?",
    "อนุมัติ"
);

if (!confirmed) return;

        button.disabled = true;
        button.textContent = "กำลังอนุมัติ...";

        const { error } = await supabaseClient
            .from("risk_reports")
            .update({
                status: "อนุมัติ"
            })
            .eq("id", id);


        if (error) {

            console.error(error);

            alert(
                "❌ อนุมัติไม่สำเร็จ\n" +
                error.message
            );

            button.disabled = false;
            button.textContent = "✅ อนุมัติ";

            return;
        }


        alert("✅ อนุมัติรายการเรียบร้อย");

        await loadReports();

        return;
    }


    // ===== ปฏิเสธ =====
    if (action === "reject") {
        const confirmed = await showConfirmModal(
    "❌",
    "ยืนยันการปฏิเสธ",
    "ต้องการปฏิเสธรายการแจ้งจุดเสี่ยงนี้หรือไม่?",
    "ปฏิเสธ"
);

if (!confirmed) return;

        button.disabled = true;
        button.textContent = "กำลังปฏิเสธ...";

        const { error } = await supabaseClient
            .from("risk_reports")
            .update({
                status: "ปฏิเสธ"
            })
            .eq("id", id);


        if (error) {

            console.error(error);

            alert(
                "❌ ปฏิเสธไม่สำเร็จ\n" +
                error.message
            );

            button.disabled = false;
            button.textContent = "❌ ปฏิเสธ";

            return;
        }


        alert("✅ ปฏิเสธรายการเรียบร้อย");

        await loadReports();

        return;
}

    // ===== แก้ไขแล้ว =====
      if (action === "resolved") {

   const confirmed = await showConfirmModal(
    "🛠️",
    "ยืนยันว่าแก้ไขแล้ว",
    "ยืนยันว่าปัญหานี้ได้รับการแก้ไขเรียบร้อยแล้วหรือไม่?",
    "แก้ไขแล้ว"
);

if (!confirmed) return;

    const { error } = await supabaseClient
        .from("risk_reports")
        .update({
            status: "แก้ไขแล้ว"
        })
        .eq("id", id);

    if (error) {
        console.error(error);
        alert("❌ บันทึกไม่สำเร็จ");
        return;
    }

    alert("✅ บันทึกว่าแก้ไขแล้วเรียบร้อย");

    await loadReports();

    return;
}

    // ===== ลบ =====
    if (action === "delete") {

       const confirmed = await showConfirmModal(
    "🗑️",
    "ยืนยันการลบ",
    "ต้องการลบรายการแจ้งจุดเสี่ยงนี้จริงหรือไม่?",
    "ลบรายการ"
);

if (!confirmed) return;


        const { error } = await supabaseClient
            .from("risk_reports")
            .delete()
            .eq("id", id);


        if (error) {

            console.error(error);

            alert(
                "❌ ลบไม่สำเร็จ\n" +
                error.message
            );

            return;
        }


        alert("🗑️ ลบรายการเรียบร้อย");

        await loadReports();
    }

});


// ==================================================
// อัปเดตสถานะ
// ==================================================

async function updateStatus(
    id,
    newStatus
) {

    const { error } =
        await supabaseClient
            .from("risk_reports")
            .update({
                status: newStatus
            })
            .eq("id", id);


    if (error) {

        alert(
            "แก้ไขไม่สำเร็จ: " +
            error.message
        );

        return;
    }


    await loadReports();
}


// ==================================================
// ลบรายการ
// ==================================================

async function deleteReport(id) {

    const confirmed =
        confirm(
            "ต้องการลบรายการนี้หรือไม่?"
        );


    if (!confirmed) return;


    const { error } =
        await supabaseClient
            .from("risk_reports")
            .delete()
            .eq("id", id);


    if (error) {

        alert(
            "ลบไม่สำเร็จ: " +
            error.message
        );

        return;
    }


    await loadReports();
}


// ==================================================
// FILTER
// ==================================================

statusFilter.addEventListener(
    "change",
    renderReports
);


// ==================================================
// REFRESH
// ==================================================

refreshButton.addEventListener(
    "click",
    loadReports
);


// ==================================================
// เช็กว่าล็อกอินค้างไว้หรือไม่
// ==================================================

async function checkSession() {

    const {
        data: { session }
    } =
        await supabaseClient.auth.getSession();


    if (!session) {

        loginSection.style.display = "flex";
        dashboardSection.style.display = "none";

        return;
    }


    const { data: adminData } =
        await supabaseClient
            .from("admin_users")
            .select("user_id")
            .eq(
                "user_id",
                session.user.id
            )
            .maybeSingle();


    if (!adminData) {

        await supabaseClient.auth.signOut();

        loginSection.style.display = "flex";
        dashboardSection.style.display = "none";

        return;
    }


    showDashboard();
}
// ==================================================
// ===== แจ้งเตือนรายงานใหม่แบบ Realtime =====
// ==================================================

function subscribeToNewReports() {

    supabaseClient
        .channel("new-risk-reports")
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "risk_reports"
            },
            async (payload) => {

                console.log("มีรายงานใหม่:", payload.new);

                alert("🔔 มีรายงานจุดเสี่ยงใหม่");

                await loadReports();
            }
        )
        .subscribe();
}
// ===== ออกจากระบบ =====

const logoutButton =
    document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        const confirmed = await showConfirmModal(
            "🚪",
            "ออกจากระบบ",
            "ต้องการออกจากระบบผู้ดูแลหรือไม่?",
            "ออกจากระบบ"
        );

        if (!confirmed) return;

        const { error } =
            await supabaseClient.auth.signOut();

        if (error) {
            console.error(error);
            return;
        }

        window.location.reload();
    });
}

    // ==================================================
// ===== ดูรูปจุดเสี่ยงแบบเต็ม =====
// ==================================================

const adminImageModal =
    document.getElementById("adminImageModal");

const adminImagePreview =
    document.getElementById("adminImagePreview");

const closeAdminImageModal =
    document.getElementById("closeAdminImageModal");


reportsContainer.addEventListener("click", (event) => {

    const image =
        event.target.closest(".report-image-wrap img");

    if (!image) return;

    adminImagePreview.src = image.src;

    adminImageModal.classList.add("show");
});


closeAdminImageModal.addEventListener("click", () => {

    adminImageModal.classList.remove("show");

});


adminImageModal.addEventListener("click", (event) => {

    if (event.target === adminImageModal) {

        adminImageModal.classList.remove("show");

    }

});

checkSession();