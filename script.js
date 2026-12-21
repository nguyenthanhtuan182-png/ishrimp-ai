// ===============================
// iSHRIMP AI
// script.js
// ===============================

let riskHistory = [];
let dataHistory = [];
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

}
// ===============================
// PHÂN TÍCH MÔI TRƯỜNG
// ===============================

function phanTich() {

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

    chart.data.labels = riskHistory.map((item, index) => index + 1);
    chart.data.datasets[0].data = riskHistory;
    chart.update();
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

    const table =
        document.getElementById("tableData");

    table.innerHTML = "";

    dataHistory.forEach((item, index) => {

        let row = table.insertRow();

        row.insertCell(0).innerHTML =
            index + 1;

        row.insertCell(1).innerHTML =
            item.nhietDo.toFixed(1) + " độ C";

        row.insertCell(2).innerHTML =
            item.doDuc + " ntu";

        row.insertCell(3).innerHTML =
            Number(item.doMan).toFixed(0) + " ppm";

        row.insertCell(4).innerHTML =
            Number(item.doOxy).toFixed(2) + " mg/l";

        row.insertCell(5).innerHTML =
            item.risk;

    });

}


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
