// ===============================
// iSHRIMP AI
// script.js
// ===============================

let riskHistory = [];
let dataHistory = [];
let firebaseHistoryRecords = [];
let chart = null;

// ===============================
// DỮ LIỆU HIỆN TẠI
// ===============================

let nhietDo = 0;
let doDuc = 0;
let doMan = 0;
let doOxy = 0;
let risk = 0;

// ===============================
// DỮ LIỆU NHẬN TỪ FIREBASE
// ===============================

window.nhietDo = 0;
window.turbidity = 0;
window.tds = 0;
window.doSimulated = 0;

// ===============================
// KHỞI TẠO
// ===============================

window.onload = function () {

    showPage("home");

    const ctx = document.getElementById("myChart");

    chart = new Chart(ctx, {

        type: "line",

        data: {

            labels: [],

            datasets: [{

                label: "Chỉ số rủi ro",

                data: [],

                borderColor: "#0077cc",

                backgroundColor: "rgba(0,119,204,0.15)",

                borderWidth: 3,

                fill: true,

                tension: 0.3,

                pointRadius: 4

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: true,

            scales: {

                y: {

                    min: 0,

                    max: 100

                }

            }

        }

    });

};

// ===============================
// CHUYỂN TRANG
// ===============================

function showPage(page) {

    document.getElementById("homePage").style.display = "none";
    document.getElementById("aboutPage").style.display = "none";
    document.getElementById("mapPage").style.display = "none";
    document.getElementById("dataPage").style.display = "none";
    document.getElementById("assistantPage").style.display = "none";

    switch (page) {

        case "home":
            document.getElementById("homePage").style.display = "block";
            break;

        case "about":
            document.getElementById("aboutPage").style.display = "block";
            break;

        case "map":
            document.getElementById("mapPage").style.display = "block";
            break;

        case "data":
            document.getElementById("dataPage").style.display = "block";
            break;

        case "assistant":
            document.getElementById("assistantPage").style.display = "block";
            break;

    }

}

// ===============================
// CẬP NHẬT DỮ LIỆU
// ===============================

function capNhatDuLieu() {

    nhietDo = Number(window.nhietDo || 0);

    doDuc = Number(window.turbidity || 0);

    if (doDuc < 0) doDuc = 0;
    if (doDuc > 1000) doDuc = 1000;

    doMan = Number(window.tds || 0);
    doOxy = Number(window.doSimulated || 0);

    if (doMan < 0) {

        doMan = 0;

    }

    document.getElementById("nhietdo").innerHTML =
        nhietDo.toFixed(1) + " độ C";

    document.getElementById("doduc").innerHTML =
        doDuc + " ntu";

    document.getElementById("doman").innerHTML =
    doMan.toFixed(0) + " ppm";

    const doElement = document.getElementById("doValue");
    if (doElement) doElement.innerHTML = doOxy.toFixed(2) + " mg/l";

    // =========================
// NHẬN RISK TỪ ESP32
// =========================

risk = Number.isFinite(Number(window.risk)) ? Number(window.risk) : 0;

    document.getElementById("risk").innerHTML = risk;

    updatePointer("tempPointer", nhietDo, 20, 40);
    updatePointer("turbidityPointer", doDuc, 0, 1000);
    updatePointer("salinityPointer", doMan, 0, 1500);
    updatePointer("doPointer", doOxy, 0, 12);
    updatePointer("riskPointer", risk, 0, 100);

    // Cập nhật bảng thông số riêng của trang Bản đồ (nếu đang có trên trang).
    if (typeof window.capNhatThongSoBanDo === "function") {
        window.capNhatThongSoBanDo();
    }

}
// ===============================
// PHÂN TÍCH MÔI TRƯỜNG
// ===============================

async function phanTich() {

    // Luôn lấy dữ liệu cảm biến và AI Risk mới nhất từ ESP32/Firebase.
    capNhatDuLieu();

    const nguyenNhan = [];
    const khuyenNghi = [];
    const coDuLieuCamBien = nhietDo > 0 || doDuc > 0 || doMan > 0 || doOxy > 0;

    // =====================================================
    // 1. PHÂN TÍCH NGUYÊN NHÂN - CHỈ DỰA TRÊN CẢM BIẾN
    // Không tự thêm nguyên nhân ngẫu nhiên hoặc suy đoán thời tiết.
    // =====================================================

    if (nhietDo > 0) {
        if (nhietDo < 24) {
            nguyenNhan.push(`Nhiệt độ nước thấp (${nhietDo.toFixed(1)} độ C), dưới ngưỡng cần cảnh giác.`);
        } else if (nhietDo > 34) {
            nguyenNhan.push(`Nhiệt độ nước cao (${nhietDo.toFixed(1)} độ C), có thể gây bất lợi cho tôm.`);
        } else if (nhietDo > 32) {
            nguyenNhan.push(`Nhiệt độ nước đang cao (${nhietDo.toFixed(1)} độ C), cần theo dõi sát.`);
        }
    }

    if (doDuc > 750) {
        nguyenNhan.push(`Độ đục rất cao (${doDuc.toFixed(0)} NTU), nước có dấu hiệu nhiều chất lơ lửng.`);
    } else if (doDuc > 500) {
        nguyenNhan.push(`Độ đục cao (${doDuc.toFixed(0)} NTU), cần kiểm tra nguồn gây đục và chất lượng nước.`);
    } else if (doDuc > 250) {
        nguyenNhan.push(`Độ đục đang tăng (${doDuc.toFixed(0)} NTU), cần tiếp tục theo dõi.`);
    }

    // TDS được hiểu là tổng chất rắn hòa tan (ppm), không gọi là độ mặn.
    if (doMan > 0 && doMan < 200) {
        nguyenNhan.push(`TDS thấp (${doMan.toFixed(0)} ppm), dưới ngưỡng tối thiểu đã đặt cho hệ thống.`);
    }

    if (coDuLieuCamBien && doOxy < 1) {
        nguyenNhan.push(`Oxy hòa tan rất thấp (${doOxy.toFixed(2)} mg/l), nguy cơ thiếu oxy nghiêm trọng.`);
    } else if (coDuLieuCamBien && doOxy < 3) {
        nguyenNhan.push(`Oxy hòa tan thấp (${doOxy.toFixed(2)} mg/l), cần tăng cường sục khí.`);
    } else if (doOxy >= 3 && doOxy < 5) {
        nguyenNhan.push(`Oxy hòa tan chưa đạt mốc 5 mg/l (${doOxy.toFixed(2)} mg/l), cần duy trì sục khí và theo dõi.`);
    }

    if (!coDuLieuCamBien) {
        nguyenNhan.push("Chưa có dữ liệu cảm biến hợp lệ để xác định nguyên nhân rủi ro.");
    } else if (nguyenNhan.length === 0) {
        nguyenNhan.push("Các thông số cảm biến hiện tại chưa ghi nhận dấu hiệu bất thường theo những ngưỡng cảnh báo đang cài đặt.");
    }

    // =====================================================
    // 2. LƯU LỊCH SỬ PHỤC VỤ BIỂU ĐỒ VÀ NHẬN ĐỊNH XU HƯỚNG
    // =====================================================

    riskHistory.push(risk);
    dataHistory.push({ nhietDo, doDuc, doMan, doOxy, risk });

    if (riskHistory.length > 20) riskHistory.shift();
    if (dataHistory.length > 20) dataHistory.shift();

    // Biểu đồ AI Risk lấy dữ liệu từ 5 lần phân tích đã lưu trên Firebase,
    // không dùng lịch sử tạm trong bộ nhớ trình duyệt.
    capNhatBang();

    // =====================================================
    // 3. PHÂN LOẠI AI RISK - GIỮ NGUYÊN NGƯỠNG CŨ CỦA WEBSITE
    // =====================================================

    let ketQua = "";

    if (risk <= 50) {
        ketQua = "🟢 BÌNH THƯỜNG";
        document.getElementById("den").style.background = "limegreen";
        document.getElementById("textTrangThai").innerHTML = "BÌNH THƯỜNG";
    } else if (risk < 70) {
        ketQua = "🟡 CẢNH BÁO";
        document.getElementById("den").style.background = "gold";
        document.getElementById("textTrangThai").innerHTML = "CẢNH BÁO";
    } else {
        ketQua = "🔴 NGUY HIỂM";
        document.getElementById("den").style.background = "red";
        document.getElementById("textTrangThai").innerHTML = "NGUY HIỂM";
    }

    // =====================================================
    // 4. KHUYẾN NGHỊ ĐIỀU KHIỂN VÀ XỬ LÝ
    // Khuyến nghị không tự gửi lệnh; việc điều khiển vẫn theo AUTO/MANUAL.
    // =====================================================

    if (!coDuLieuCamBien) {
        khuyenNghi.push("Kiểm tra kết nối cảm biến, ESP32 và dữ liệu Firebase trước khi đưa ra quyết định điều khiển.");
    } else {
        if (doOxy < 3) {
            khuyenNghi.push("Ưu tiên bật hoặc duy trì hệ thống tạo oxi ở mức phù hợp; kiểm tra hoạt động của động cơ và nguồn điện.");
        } else if (doOxy >= 3 && doOxy < 5) {
            khuyenNghi.push("Duy trì tạo oxi và theo dõi chỉ số nồng độ oxi cho đến khi đạt mốc mục tiêu 5 mg/l.");
        }
        if (doOxy < 1) {
            khuyenNghi.push("Cảnh báo khẩn: kiểm tra ngay tình trạng không khí xung quanh đìa, thiết bị tạo oxi, nguồn điện và tình trạng ao nuôi.");
        }
        if (nhietDo > 34) {
            khuyenNghi.push("Kiểm tra nhiệt độ nước, xem xét biện pháp giảm nhiệt phù hợp và tránh thay đổi môi trường đột ngột.");
        } else if (nhietDo > 32) {
            khuyenNghi.push("Theo dõi nhiệt độ thường xuyên; kiểm tra điều kiện che phủ và lưu thông nước.");
        }
        if (nhietDo > 0 && nhietDo < 24) {
            khuyenNghi.push("Theo dõi biến động nhiệt độ và hạn chế các thao tác làm tôm bị sốc nhiệt.");
        }
        if (doDuc > 750) {
            khuyenNghi.push("Kiểm tra nguồn gây đục và chất lượng nước; chỉ vận hành bơm/thay nước khi đã đánh giá nguồn nước cấp phù hợp.");
        } else if (doDuc > 500) {
            khuyenNghi.push("Kiểm tra độ đục và theo dõi lại sau khi hệ thống xử lý hoặc lưu thông nước hoạt động.");
        }
        if (doMan > 0 && doMan < 200) {
            khuyenNghi.push("Kiểm tra lại cảm biến TDS và nguồn nước; không điều chỉnh nước chỉ dựa trên một lần đo.");
        }

        if (risk >= 70) {
            khuyenNghi.push("AI Risk đang ở mức nguy hiểm: kiểm tra trực tiếp các thông số, thiết bị và tình trạng ao nuôi; ưu tiên xử lý nguyên nhân bất thường đã được cảm biến ghi nhận.");
        } else if (risk > 50) {
            khuyenNghi.push("AI Risk đang ở mức cảnh báo: tăng tần suất theo dõi các cảm biến và chuẩn bị phương án xử lý nếu chỉ số tiếp tục tăng.");
        }

        if (khuyenNghi.length === 0) {
            khuyenNghi.push("Tiếp tục duy trì chế độ vận hành hiện tại và theo dõi định kỳ các thông số môi trường.");
        }
    }

    // =====================================================
    // 5. DỰ BÁO XU HƯỚNG TỪ LỊCH SỬ ĐÃ GHI NHẬN
    // Chỉ nhận định xu hướng; không khẳng định dự báo tương lai chính xác.
    // =====================================================

    let duBao = "";
    const lichSuTruoc = dataHistory.slice(0, -1);

    if (lichSuTruoc.length < 2) {
        duBao = "Chưa đủ dữ liệu lịch sử để nhận định xu hướng. Hãy tiếp tục ghi nhận và phân tích các lần đo tiếp theo. Kết quả hiện tại chỉ phản ánh trạng thái tại thời điểm đo.";
    } else {
        const ganDay = lichSuTruoc.slice(-3);
        const riskTruoc = ganDay.reduce((sum, item) => sum + item.risk, 0) / ganDay.length;
        const chenhlechRisk = risk - riskTruoc;

        if (chenhlechRisk > 5) {
            duBao = `AI Risk đang tăng so với trung bình các lần ghi nhận gần đây (tăng khoảng ${chenhlechRisk.toFixed(1)} điểm). Nếu các thông số bất lợi tiếp tục diễn biến theo chiều hướng này, mức rủi ro có thể tăng; cần theo dõi sát và xử lý nguyên nhân đã xác định.`;
        } else if (chenhlechRisk < -5) {
            duBao = `AI Risk đang giảm so với trung bình các lần ghi nhận gần đây (giảm khoảng ${Math.abs(chenhlechRisk).toFixed(1)} điểm). Môi trường có dấu hiệu cải thiện, nhưng cần tiếp tục theo dõi để xác nhận xu hướng ổn định.`;
        } else {
            duBao = `AI Risk tương đối ổn định so với các lần ghi nhận gần đây (chênh lệch khoảng ${Math.abs(chenhlechRisk).toFixed(1)} điểm). Chưa ghi nhận biến động rõ rệt; tiếp tục theo dõi các thông số cảm biến.`;
        }
    }

    if (!coDuLieuCamBien) {
        duBao = "Chưa có dữ liệu cảm biến hợp lệ. Hệ thống chưa thể nhận định xu hướng môi trường.";
    }

    // =====================================================
    // 6. HIỂN THỊ KẾT QUẢ
    // =====================================================

    document.getElementById("ketqua").innerHTML = ketQua;
    document.getElementById("nguyennhan").innerHTML = nguyenNhan.join("<br>");
    document.getElementById("khuyennghi").innerHTML = khuyenNghi.join("<br>");
    document.getElementById("dubao").innerHTML = duBao;

    // Chỉ lưu một bản ghi khi người dùng chủ động nhấn nút phân tích.
    // Không ghi bản ghi rỗng khi chưa có dữ liệu cảm biến hợp lệ.
    const analysisStatus = document.getElementById("analysisHistoryStatus");
    if (!coDuLieuCamBien) {
        if (analysisStatus) analysisStatus.textContent = "Chưa lưu: không có dữ liệu cảm biến hợp lệ để phân tích.";
        return;
    }
    if (typeof window.luuLichSuPhanTich === "function") {
        if (analysisStatus) analysisStatus.textContent = "Đang lưu kết quả phân tích lên Firebase...";
        const saved = await window.luuLichSuPhanTich({
            temperature: Number(nhietDo),
            turbidity: Number(doDuc),
            tds: Number(doMan),
            do_simulated: Number(doOxy),
            risk: Number(risk),
            result: ketQua,
            causes: nguyenNhan.join("\n"),
            recommendations: khuyenNghi.join("\n"),
            trend: duBao
        });
        if (analysisStatus) analysisStatus.textContent = saved
            ? "Đã lưu kết quả phân tích. Firebase giữ tối đa 5 lần gần nhất."
            : "Chưa lưu được kết quả phân tích. Vui lòng kiểm tra kết nối và quyền Firebase.";
    } else if (analysisStatus) {
        analysisStatus.textContent = "Chức năng lưu lịch sử phân tích chưa sẵn sàng. Hãy tải lại trang.";
    }

}

//=====================================
// Cập nhật vị trí con trỏ Gauge
//=====================================

function updatePointer(id, value, min, max) {

    const pointer = document.getElementById(id);

    if (!pointer) return;

    let percent =

        (value - min) /

        (max - min) * 100;

    percent =

        Math.max(
            0,
            Math.min(100, percent)
        );

    pointer.style.left =
        percent + "%";

}

// ===============================
// CẬP NHẬT BẢNG DỮ LIỆU
// ===============================

function capNhatBang() {
    const table = document.getElementById("tableData");
    if (!table) return;

    table.replaceChildren();

    if (!firebaseHistoryRecords.length) {
        const row = table.insertRow();
        const cell = row.insertCell(0);
        cell.colSpan = 7;
        cell.textContent = "Chưa có bản ghi lịch sử. Hãy chờ ESP32 gửi lần đo tiếp theo.";
        return;
    }

    firebaseHistoryRecords.forEach((item, index) => {
        const row = table.insertRow();
        const values = [
            index === 0 ? "Mới nhất" : `Lần ${index + 1}`,
            item.timestamp > 0
                ? new Date(item.timestamp).toLocaleString("vi-VN", {
                    day: "2-digit", month: "2-digit", year: "numeric",
                    hour: "2-digit", minute: "2-digit", second: "2-digit"
                  })
                : "—",
            `${Number(item.temperature).toFixed(1)} độ C`,
            `${Number(item.turbidity).toFixed(0)} NTU`,
            `${Number(item.tds).toFixed(0)} ppm`,
            `${Number(item.do_simulated).toFixed(2)} mg/l`,
            `${Number(item.risk).toFixed(0)}/100`
        ];
        values.forEach((value) => {
            const cell = row.insertCell();
            cell.textContent = value;
        });
    });
}

// Lắng nghe lịch sử lưu trên Firebase để mọi thiết bị xem cùng một dữ liệu.
window.addEventListener("load", () => {
    const waitForHistory = setInterval(() => {
        if (typeof window.langNgheLichSuCamBien !== "function") return;
        clearInterval(waitForHistory);
        window.langNgheLichSuCamBien((records) => {
            firebaseHistoryRecords = Array.isArray(records) ? records.slice(0, 3) : [];
            capNhatBang();
        });
    }, 250);
});


// ===============================
// BIỂU ĐỒ 5 LẦN PHÂN TÍCH GẦN NHẤT
// Dữ liệu lấy trực tiếp từ Firebase analysisHistory.
// Sắp xếp trên biểu đồ từ cũ đến mới để dễ quan sát xu hướng.
// ===============================
function capNhatBieuDoRisk(records) {
    if (!chart) return;
    const latestFive = (Array.isArray(records) ? records : []).slice(0, 5).reverse();
    const labels = latestFive.map((item) => {
        const time = Number(item.timestamp || 0);
        if (!time) return "Không rõ giờ";
        return new Date(time).toLocaleString("vi-VN", {
            day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
        });
    });
    const values = latestFive.map((item) => {
        const value = Number(item.risk);
        return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
    });
    const pointColors = values.map((value) => value >= 70 ? "#dc3545" : value > 50 ? "#f0ad00" : "#198754");
    chart.data.labels = labels;
    chart.data.datasets[0].data = values;
    chart.data.datasets[0].pointBackgroundColor = pointColors;
    chart.data.datasets[0].pointBorderColor = pointColors;
    chart.update();
}

// ===============================
// HIỂN THỊ 5 LẦN PHÂN TÍCH GẦN NHẤT TỪ FIREBASE
// ===============================
function renderAnalysisHistory(records) {
    capNhatBieuDoRisk(records);
    const table = document.getElementById("analysisHistoryTable");
    const status = document.getElementById("analysisHistoryStatus");
    if (!table) return;
    table.replaceChildren();
    if (!records || records.length === 0) {
        const row = table.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 8;
        cell.textContent = "Chưa có kết quả phân tích được lưu. Hãy nhấn Phân tích môi trường để tạo bản ghi.";
        if (status) status.textContent = "Đang lưu tối đa 5 lần phân tích gần nhất.";
        return;
    }
    const formatTime = (value) => {
        const date = new Date(Number(value));
        return Number.isNaN(date.getTime()) ? "Không rõ thời gian" : date.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    };
    const labels = ["Lần phân tích", "Thời gian", "AI Risk", "Nhiệt độ", "Độ đục", "TDS", "DO", "Đánh giá"];
    records.slice(0, 5).forEach((item, index) => {
        const row = table.insertRow();
        const risk = Number(item.risk || 0);
        const resultText = String(item.result || "Chưa phân loại").replace(/[🟢🟡🔴]/gu, "").trim();
        const values = [
            index === 0 ? "Mới nhất" : `Lần ${index + 1}`,
            formatTime(item.timestamp),
            `${risk.toFixed(0)}/100`,
            `${Number(item.temperature || 0).toFixed(1)} °C`,
            `${Number(item.turbidity || 0).toFixed(0)} NTU`,
            `${Number(item.tds || 0).toFixed(0)} ppm`,
            `${Number(item.do_simulated || 0).toFixed(2)} mg/l`,
            resultText
        ];
        values.forEach((value, cellIndex) => {
            const cell = row.insertCell();
            cell.textContent = String(value);
            cell.setAttribute("data-label", labels[cellIndex]);
            if (cellIndex === 2) {
                const badge = document.createElement("span");
                badge.className = `analysis-risk ${risk >= 70 ? "danger" : risk > 50 ? "warning" : "safe"}`;
                badge.textContent = String(value);
                cell.textContent = "";
                cell.appendChild(badge);
            }
            if (cellIndex === 7) {
                const normalized = resultText.toLowerCase();
                cell.style.fontWeight = "700";
                if (normalized.includes("nguy hiểm")) cell.style.color = "#a52822";
                else if (normalized.includes("cảnh báo")) cell.style.color = "#946200";
                else if (normalized.includes("bình thường")) cell.style.color = "#176b38";
            }
        });
    });
    if (status) status.textContent = `Đang hiển thị ${Math.min(records.length, 5)}/5 kết quả phân tích gần nhất. Đồng bộ từ Firebase.`;
}

window.addEventListener("load", () => {
    let attempts = 0;
    const waitForAnalysisHistory = setInterval(() => {
        if (typeof window.langNgheLichSuPhanTich === "function") {
            clearInterval(waitForAnalysisHistory);
            window.langNgheLichSuPhanTich(renderAnalysisHistory);
        } else if (++attempts >= 40) {
            clearInterval(waitForAnalysisHistory);
            const status = document.getElementById("analysisHistoryStatus");
            if (status) status.textContent = "Không khởi tạo được kết nối lịch sử phân tích. Hãy tải lại trang.";
        }
    }, 250);
});

// =====================================================
// ĐIỀU KHIỂN THIẾT BỊ QUA FIREBASE
// Nhánh lệnh: TomHumAI/control
// =====================================================
const deviceControlState = {
    mode: "auto",
    pump: false,
    aerator: false,
    speed: "slow",
    lighting: false,
    spareRelay: false,
    spareServoAngle: 0
};

let deviceControlListenerReady = false;

function renderDeviceControls() {
    const manual = deviceControlState.mode === "manual";
    const modeLabel = document.getElementById("controlModeLabel");
    if (!modeLabel) return;

    modeLabel.textContent = manual ? "ĐIỀU KHIỂN QUA PHẦN MỀM" : "TỰ ĐỘNG";
    document.getElementById("autoModeBtn").classList.toggle("active", !manual);
    document.getElementById("manualModeBtn").classList.toggle("active", manual);
    document.getElementById("controlModeHelp").textContent = manual
        ? "Chế độ Điều khiển qua phần mềm-Lệnh trên website ưu tiên điều khiển bơm, động cơ và tốc độ."
        : "Chế độ tự động-ESP32 tự điều khiển bơm và động cơ tạo Oxi theo cảm biến.";

    const pumpBtn = document.getElementById("pumpToggleBtn");
    const aeratorBtn = document.getElementById("aeratorToggleBtn");
    const slowBtn = document.getElementById("slowSpeedBtn");
    const fastBtn = document.getElementById("fastSpeedBtn");
    [pumpBtn, aeratorBtn, slowBtn, fastBtn].forEach(btn => btn.disabled = !manual);

    document.getElementById("pumpStatus").textContent = manual
        ? (deviceControlState.pump ? "ĐANG BẬT (lệnh MANUAL)" : "ĐANG TẮT (lệnh MANUAL)")
        : "ESP32 tự điều khiển theo nhiệt độ / TDS";
    document.getElementById("aeratorStatus").textContent = manual
        ? (deviceControlState.aerator ? "ĐANG BẬT (lệnh MANUAL)" : "ĐANG TẮT (lệnh MANUAL)")
        : "ESP32 tự điều khiển theo DO";
    document.getElementById("speedStatus").textContent = manual
        ? "Chọn một trong hai mức NHANH hoặc CHẬM."
        : "ESP32 tự chọn NHANH/CHẬM theo DO.";
    document.getElementById("lightingStatus").textContent =
        deviceControlState.lighting ? "ĐANG BẬT" : "ĐANG TẮT";
    document.getElementById("spareRelayStatus").textContent = deviceControlState.spareRelay ? "ĐANG BẬT" : "ĐANG TẮT";
    document.getElementById("spareRelayBtn").textContent = deviceControlState.spareRelay ? "TẮT RELAY" : "BẬT RELAY";
    document.getElementById("spareServoStatus").textContent = `Góc hiện tại: ${deviceControlState.spareServoAngle}°`;

    document.getElementById("lightingToggleBtn").textContent =
        deviceControlState.lighting ? "TẮT ĐÈN" : "BẬT ĐÈN";
    pumpBtn.textContent = deviceControlState.pump ? "TẮT BƠM" : "BẬT BƠM";
    aeratorBtn.textContent = deviceControlState.aerator ? "TẮT ĐỘNG CƠ" : "BẬT ĐỘNG CƠ";
    document.getElementById("deviceCommandMessage").textContent =
        manual ? "Đang ở chế độ MANUAL. Các lệnh điều khiển được gửi đến ESP32."
               : "Đang ở chế độ AUTO. ESP32 điều khiển theo cảm biến.";
}

async function sendDeviceControl(patch) {
    if (typeof window.guiLenhThietBi !== "function") {
        alert("Chức năng gửi lệnh Firebase chưa sẵn sàng.");
        return;
    }
    const ok = await window.guiLenhThietBi(patch);
    if (ok) {
        Object.assign(deviceControlState, patch);
        renderDeviceControls();
    }
}

function setDeviceMode(mode) {
    if (mode !== "auto" && mode !== "manual") return;
    sendDeviceControl({ mode });
}

function toggleDevice(device) {
    if (device === "lighting") {
        sendDeviceControl({ lighting: !deviceControlState.lighting });
        return;
    }
    if (device === "spareRelay") {
        sendDeviceControl({ spareRelay: !deviceControlState.spareRelay });
        return;
    }
    if (deviceControlState.mode !== "manual") return;
    if (device === "pump") sendDeviceControl({ pump: !deviceControlState.pump });
    if (device === "aerator") sendDeviceControl({ aerator: !deviceControlState.aerator });
}

function setDeviceSpeed(speed) {
    if (deviceControlState.mode !== "manual") return;
    if (speed !== "fast" && speed !== "slow") return;
    deviceControlState.speed = speed;
    renderDeviceControls();
    sendDeviceControl({ speed });
}

// Servo dự phòng: mỗi lần nhấn thay đổi góc 5 độ, giới hạn 0–180 độ.
function stepSpareServo(delta) {
    const nextAngle = Math.max(0, Math.min(180, deviceControlState.spareServoAngle + delta));
    if (nextAngle === deviceControlState.spareServoAngle) return;
    deviceControlState.spareServoAngle = nextAngle;
    renderDeviceControls();
    sendDeviceControl({ spareServoAngle: nextAngle });
}

window.addEventListener("load", () => {
    renderDeviceControls();
    // Lắng nghe trạng thái/lệnh trên Firebase mà không ảnh hưởng listener cảm biến.
    const waitForFirebase = setInterval(() => {
        if (deviceControlListenerReady || typeof window.langNgheLenhThietBi !== "function") return;
        deviceControlListenerReady = true;
        clearInterval(waitForFirebase);
        window.langNgheLenhThietBi((commands) => {
            if (!commands) return;
            if (commands.mode === "auto" || commands.mode === "manual") deviceControlState.mode = commands.mode;
            if (typeof commands.pump === "boolean") deviceControlState.pump = commands.pump;
            if (typeof commands.aerator === "boolean") deviceControlState.aerator = commands.aerator;
            if (commands.speed === "fast" || commands.speed === "slow") deviceControlState.speed = commands.speed;
            if (typeof commands.lighting === "boolean") deviceControlState.lighting = commands.lighting;
            if (typeof commands.spareRelay === "boolean") deviceControlState.spareRelay = commands.spareRelay;
            if (Number.isFinite(Number(commands.spareServoAngle))) deviceControlState.spareServoAngle = Math.max(0, Math.min(180, Number(commands.spareServoAngle)));
            renderDeviceControls();
        });
    }, 250);
});


// ===============================
// QUẢN LÝ NHIỀU VÙNG NUÔI - CHỨC NĂNG ĐỘC LẬP
// ===============================
(function khoiTaoBanDoVungNuoi() {
    const get = (id) => document.getElementById(id);
    let farms = {};
    let selectedFarmId = null;
    let isCreatingNew = false;

    window.capNhatThongSoBanDo = function () {
        // Luồng cảm biến hiện tại chỉ gắn với vùng legacy (vùng đã dùng trước khi mở rộng nhiều vùng).
        // Các vùng mới chưa có trạm ESP32 riêng phải hiển thị rõ trạng thái chưa có dữ liệu.
        const hasLinkedSensor = selectedFarmId === "legacy";
        const values = hasLinkedSensor ? [
            ["farmMapTemperature", `${Number(window.nhietDo || 0).toFixed(1)} độ C`],
            ["farmMapTurbidity", `${Number(window.turbidity || 0).toFixed(0)} NTU`],
            ["farmMapTds", `${Number(window.tds || 0).toFixed(0)} ppm`],
            ["farmMapDo", `${Number(window.doSimulated || 0).toFixed(2)} mg/l`],
            ["farmMapRisk", `${Number(window.risk || 0).toFixed(0)}/100`]
        ] : [
            ["farmMapTemperature", "Chưa có dữ liệu"],
            ["farmMapTurbidity", "Chưa có dữ liệu"],
            ["farmMapTds", "Chưa có dữ liệu"],
            ["farmMapDo", "Chưa có dữ liệu"],
            ["farmMapRisk", "Chưa có dữ liệu"]
        ];
        values.forEach(([id, value]) => {
            const element = get(id);
            if (element) element.textContent = value;
        });
    };

    function showFarmOnMap(farm) {
        if (!farm) return;
        const lat = Number(farm.latitude);
        const lng = Number(farm.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return;
        const mapFrame = get("farmMapFrame");
        const mapLabel = get("farmMapLocationLabel");
        if (mapFrame) mapFrame.src = `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&z=16&output=embed`;
        if (mapLabel) mapLabel.textContent = `📍 Vùng nuôi: ${farm.name || "Chưa đặt tên"} | Tọa độ: ${lat}, ${lng}`;
    }

    function fillForm(id) {
        const farm = farms[id];
        if (!farm) return;
        selectedFarmId = id;
        isCreatingNew = false;
        get("farmName").value = farm.name || "";
        get("farmLat").value = farm.latitude ?? "";
        get("farmLng").value = farm.longitude ?? "";
        get("btnSaveFarmLocation").textContent = "Lưu thay đổi vùng nuôi";
        const deleteButton = get("btnDeleteFarm");
        deleteButton.disabled = false;
        deleteButton.style.opacity = "1";
        showFarmOnMap(farm);
        renderFarmList();
        window.capNhatThongSoBanDo();
        get("farmLocationMessage").textContent = `Đang chọn: ${farm.name || "Vùng nuôi"}.`;
    }

    function renderFarmList() {
        const list = get("farmList");
        if (!list) return;
        list.replaceChildren();
        const entries = Object.entries(farms).filter(([, farm]) => farm && Number.isFinite(Number(farm.latitude)) && Number.isFinite(Number(farm.longitude)));
        if (!entries.length) {
            const empty = document.createElement("p");
            empty.textContent = "Chưa có vùng nuôi. Hãy nhấn Thêm vùng nuôi mới.";
            empty.style.color = "#666";
            list.appendChild(empty);
            return;
        }
        entries.sort((a, b) => String(a[1].name || "").localeCompare(String(b[1].name || ""), "vi"));
        entries.forEach(([id, farm]) => {
            const card = document.createElement("button");
            card.type = "button";
            card.className = id === selectedFarmId ? "farm-list-item is-selected" : "farm-list-item";
            card.setAttribute("aria-pressed", id === selectedFarmId ? "true" : "false");
            const name = document.createElement("strong");
            name.textContent = farm.name || "Vùng nuôi chưa đặt tên";
            const coords = document.createElement("small");
            coords.style.cssText = "display:block;margin-top:5px;color:#555;";
            coords.textContent = `${farm.latitude}, ${farm.longitude}`;
            card.append(name, coords);
            card.addEventListener("click", () => fillForm(id));
            list.appendChild(card);
        });
    }

    function startNewFarm() {
        selectedFarmId = null;
        isCreatingNew = true;
        get("farmName").value = "";
        get("farmLat").value = "";
        get("farmLng").value = "";
        get("btnSaveFarmLocation").textContent = "Lưu vùng nuôi mới";
        get("btnDeleteFarm").disabled = true;
        get("btnDeleteFarm").style.opacity = ".55";
        window.capNhatThongSoBanDo();
        get("farmLocationMessage").textContent = "Nhập thông tin vùng nuôi mới rồi nhấn Lưu vùng nuôi mới.";
        renderFarmList();
        get("farmName").focus();
    }

    async function saveFarm() {
        const name = (get("farmName").value || "").trim();
        const latitudeText = get("farmLat").value;
        const longitudeText = get("farmLng").value;
        const latitude = Number(latitudeText);
        const longitude = Number(longitudeText);
        const message = get("farmLocationMessage");
        if (!name) { message.textContent = "Vui lòng nhập tên vùng nuôi."; get("farmName").focus(); return; }
        if (latitudeText === "" || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) { message.textContent = "Vĩ độ phải nằm trong khoảng từ -90 đến 90."; get("farmLat").focus(); return; }
        if (longitudeText === "" || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) { message.textContent = "Kinh độ phải nằm trong khoảng từ -180 đến 180."; get("farmLng").focus(); return; }
        if (typeof window.luuVungNuoi !== "function") { message.textContent = "Firebase chưa sẵn sàng. Vui lòng thử lại."; return; }

        const button = get("btnSaveFarmLocation");
        const oldText = button.textContent;
        button.disabled = true;
        button.textContent = "Đang lưu...";
        message.textContent = "Đang lưu vùng nuôi...";
        try {
            const savedId = await window.luuVungNuoi(isCreatingNew ? null : selectedFarmId, { name, latitude, longitude });
            selectedFarmId = savedId;
            isCreatingNew = false;
            farms[savedId] = { name, latitude, longitude, updatedAt: Date.now() };
            fillForm(savedId);
            message.textContent = "Đã lưu vùng nuôi thành công.";
        } catch (error) {
            console.error(error);
            message.textContent = "Lưu thất bại. Hãy kiểm tra kết nối và quyền Firebase.";
        } finally {
            button.disabled = false;
            button.textContent = isCreatingNew ? oldText : "Lưu thay đổi vùng nuôi";
        }
    }

    async function deleteSelectedFarm() {
        if (!selectedFarmId || !farms[selectedFarmId]) return;
        const farmName = farms[selectedFarmId].name || "vùng nuôi này";
        if (!window.confirm(`Bạn có chắc muốn xóa ${farmName}? Thao tác này không thể hoàn tác.`)) return;
        try {
            await window.xoaVungNuoi(selectedFarmId);
            delete farms[selectedFarmId];
            selectedFarmId = null;
            startNewFarm();
            get("farmLocationMessage").textContent = `Đã xóa ${farmName}.`;
            const remaining = Object.entries(farms);
            if (remaining.length) fillForm(remaining[0][0]);
            else {
                get("farmMapLocationLabel").textContent = "📍 Chưa có vùng nuôi được lưu";
                get("farmMapFrame").src = "https://maps.google.com/maps?q=Song%20Cau%20Dak%20Lak%20Vietnam&z=12&output=embed";
            }
        } catch (error) {
            console.error(error);
            get("farmLocationMessage").textContent = "Xóa vùng nuôi thất bại. Hãy kiểm tra kết nối Firebase.";
        }
    }

    function initialize() {
        const saveButton = get("btnSaveFarmLocation");
        if (!saveButton || saveButton.dataset.multiFarmInit === "true") return;
        saveButton.dataset.multiFarmInit = "true";
        saveButton.addEventListener("click", saveFarm);
        get("btnNewFarm")?.addEventListener("click", startNewFarm);
        get("btnDeleteFarm")?.addEventListener("click", deleteSelectedFarm);

        if (typeof window.langNgheDanhSachVungNuoi === "function") {
            window.langNgheDanhSachVungNuoi((data) => {
                farms = data || {};
                renderFarmList();
                if (selectedFarmId && farms[selectedFarmId]) fillForm(selectedFarmId);
                else {
                    const first = Object.keys(farms)[0];
                    if (first) fillForm(first);
                    else startNewFarm();
                }
            });
        }
        window.capNhatThongSoBanDo();
    }

    window.addEventListener("load", () => {
        initialize();
        const waitForFirebase = setInterval(() => {
            if (typeof window.luuVungNuoi === "function" && typeof window.langNgheDanhSachVungNuoi === "function") {
                clearInterval(waitForFirebase);
                initialize();
            }
        }, 250);
    });
})();
