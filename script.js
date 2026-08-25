// ==================================================
// CWK RiskMap - SUPABASE
// ==================================================

const SUPABASE_URL = "https://nbaldfateusfajfjfgqh.supabase.co";
const SUPABASE_KEY = "sb_publishable_klf5ov8nyCIo_Ke_hUfeag_m3sQBkG2";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ==================================================
// เมนูมือถือ
// ==================================================

const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");

if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", () => {
        navMenu.classList.toggle("active");
    });

    navMenu.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navMenu.classList.remove("active");
        });
    });
}


// ==================================================
// แจ้งจุดเสี่ยง
// ==================================================

const riskForm = document.getElementById("riskForm");
const reportMessage = document.getElementById("reportMessage");
            const reportType =
    document.getElementById("reportType");

const reportTypeOther =
    document.getElementById("reportTypeOther");

reportType.addEventListener("change", () => {

    if (reportType.value === "อื่น") {
        reportTypeOther.style.display = "block";
        reportTypeOther.required = true;
    } else {
        reportTypeOther.style.display = "none";
        reportTypeOther.required = false;
        reportTypeOther.value = "";
    }

});

if (riskForm) {
    riskForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        reportMessage.style.display = "block";
        reportMessage.innerHTML = "กำลังส่งข้อมูล...";

        const reportData = {
            name:
                document.getElementById("reportName").value.trim()
                || "ไม่ระบุชื่อ",

            location:
                document.getElementById("reportLocation").value.trim(),

            type:
                document.getElementById("reportType").value,

            level:
                document.getElementById("reportLevel").value,

            details:
                document.getElementById("reportDetails").value.trim(),

            status: "รอตรวจสอบ"
        };

// ===== อัปโหลดรูปจุดเสี่ยง =====

let imageUrl = null;

const imageFile =
    document.getElementById("reportImage").files[0];

if (imageFile) {

    const fileName =
        `${Date.now()}-${imageFile.name}`;

    const { error: uploadError } =
        await supabaseClient.storage
            .from("risk-images")
            .upload(fileName, imageFile);

    if (uploadError) {

        console.error(uploadError);

        reportMessage.innerHTML = `
            ❌ อัปโหลดรูปไม่สำเร็จ
            <br>
            <small>${uploadError.message}</small>
        `;

        return;
    }

    const { data: publicData } =
        supabaseClient.storage
            .from("risk-images")
            .getPublicUrl(fileName);

    imageUrl = publicData.publicUrl;
}

reportData.image_url = imageUrl;

        const { data, error } =
            await supabaseClient
                .from("risk_reports")
                .insert([reportData]);


        if (error) {

            console.error(error);

            reportMessage.innerHTML = `
                ❌ ส่งข้อมูลไม่สำเร็จ
                <br>
                <small>${error.message}</small>
            `;

            return;
        }


        reportMessage.innerHTML = `
            ✅ ส่งแจ้งจุดเสี่ยงเรียบร้อยแล้ว
            <br>
            <small>
                ข้อมูลถูกส่งไปยังระบบและรอผู้ดูแลตรวจสอบ
            </small>
        `;

        riskForm.reset();
    });
}


// ==================================================
// แบบประเมินความพึงพอใจ
// ==================================================

const surveyForm = document.getElementById("surveyForm");
const surveyMessage = document.getElementById("surveyMessage");

if (surveyForm) {
    surveyForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        surveyMessage.style.display = "block";
        surveyMessage.innerHTML = "กำลังส่งแบบประเมิน...";


        const surveyData = {

            visitor_type:
                document.getElementById("visitorType").value,

            q1:
                Number(
                    document.querySelector(
                        'input[name="q1"]:checked'
                    )?.value
                ),

            q2:
                Number(
                    document.querySelector(
                        'input[name="q2"]:checked'
                    )?.value
                ),

            q3:
                Number(
                    document.querySelector(
                        'input[name="q3"]:checked'
                    )?.value
                ),

            q4:
                Number(
                    document.querySelector(
                        'input[name="q4"]:checked'
                    )?.value
                ),

            q5:
                Number(
                    document.querySelector(
                        'input[name="q5"]:checked'
                    )?.value
                ),

            suggestion:
                document.getElementById("suggestion").value.trim()
        };


        const { data, error } =
            await supabaseClient
                .from("surveys")
                .insert([surveyData]);


        if (error) {

            console.error(error);

            surveyMessage.innerHTML = `
                ❌ ส่งแบบประเมินไม่สำเร็จ
                <br>
                <small>${error.message}</small>
            `;

            return;
        }


        surveyMessage.innerHTML = `
            ✅ ขอบคุณสำหรับการประเมิน
            <br>
            <small>
                บันทึกข้อมูลลงระบบเรียบร้อยแล้ว
            </small>
        `;

        surveyForm.reset();
    });
}


console.log("CWK RiskMap เชื่อม Supabase แล้ว");
// ==================================================
// ===== แสดงจุดเสี่ยงที่ Admin อนุมัติ =====
// ==================================================

const approvedReportsContainer =
    document.getElementById("approvedReportsContainer");


function safeText(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


async function loadApprovedReports() {

    if (!approvedReportsContainer) return;


    const { data, error } =
        await supabaseClient
            .from("risk_reports")
            .select("*")
            .eq("status", "อนุมัติ")
            .order("created_at", {
                ascending: false
            });


    if (error) {

        console.error(error);

        approvedReportsContainer.innerHTML = `
            <p>
                ไม่สามารถโหลดข้อมูลจุดเสี่ยงได้
            </p>
        `;

        return;
    }


    if (!data || data.length === 0) {

        approvedReportsContainer.innerHTML = `
            <p class="no-approved-report">
                ยังไม่มีจุดเสี่ยงที่ได้รับการอนุมัติเพิ่มเติม
            </p>
        `;

        return;
    }


    approvedReportsContainer.innerHTML =
        data.map(report => {

            let levelClass = "approved-watch";

            if (report.level === "ต่ำ") {
                levelClass = "approved-low";
            }

            if (report.level === "ปานกลาง") {
                levelClass = "approved-medium";
            }

            if (report.level === "สูง") {
                levelClass = "approved-high";
            }


            return `
                <article
    class="approved-report-card ${levelClass} clickable-risk"
    data-image="${safeText(report.image_url || "")}"
>

                    <span class="approved-badge">
                        ${safeText(report.level)}
                    </span>

                    <h3>
                        ${safeText(report.location)}
                    </h3>

                    <p class="approved-type">
                        ประเภท: ${safeText(report.type)}
                    </p>

                    <p>
                        ${safeText(report.details)}
                    </p>

                </article>
            `;

        }).join("");
}


loadApprovedReports();
// ==================================================
// ===== เปิดรูปจุดเสี่ยงแบบ Modal =====
// ==================================================

const riskModal =
    document.getElementById("riskModal");

const riskModalImage =
    document.getElementById("riskModalImage");

const riskModalTitle =
    document.getElementById("riskModalTitle");

const riskModalDetails =
    document.getElementById("riskModalDetails");

const closeRiskModal =
    document.getElementById("closeRiskModal");


document.querySelectorAll(".clickable-risk").forEach((card) => {

    card.addEventListener("click", () => {

        const image = card.dataset.image;

        const title =
            card.querySelector("h3")?.textContent.trim() || "";

        const details =
            card.querySelector("p")?.textContent.trim() || "";

          if (image) {
            riskModalImage.src = image;
         riskModalImage.style.display = "block";
    } else {
    riskModalImage.removeAttribute("src");
    riskModalImage.style.display = "none";
}

        riskModalTitle.textContent = title;

        riskModalDetails.textContent = details;

        riskModal.classList.add("show");
    });

});
        // ===== การ์ดจุดเสี่ยงที่อนุมัติจาก Supabase =====

approvedReportsContainer.addEventListener("click", (event) => {

    const card = event.target.closest(".clickable-risk");

    if (!card) return;

    const image = card.dataset.image;

    const title =
        card.querySelector("h3")?.textContent.trim() || "";

    const paragraphs = card.querySelectorAll("p");

    const details =
        paragraphs.length > 0
            ? paragraphs[paragraphs.length - 1].textContent.trim()
            : "";

    if (image) {
        riskModalImage.src = image;
        riskModalImage.style.display = "block";
    } else {
        riskModalImage.removeAttribute("src");
        riskModalImage.style.display = "none";
    }

    riskModalTitle.textContent = title;
    riskModalDetails.textContent = details;

    riskModal.classList.add("show");
});

closeRiskModal.addEventListener("click", () => {
    riskModal.classList.remove("show");
});


riskModal.addEventListener("click", (event) => {

    if (event.target === riskModal) {
        riskModal.classList.remove("show");
    }

});