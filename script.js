// ===============================
// TÔM HÙM XANH AI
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

    // Luôn lấy dữ liệu mới nhất

    capNhatDuLieu();

    let nguyenNhan = [];

    let khuyenNghi = [];

    // =========================
// NHIỆT ĐỘ
// =========================

if (nhietDo < 26) {

    nguyenNhan.push(
        "Nhiệt độ nước thấp hơn ngưỡng tối ưu."
    );

}
else if (nhietDo > 34) {

    nguyenNhan.push(
        "Nhiệt độ nước ở mức rất cao."
    );

}
else if (nhietDo > 32) {

    nguyenNhan.push(
        "Nhiệt độ nước đang cao hơn mức tối ưu."
    );

}
else if (nhietDo > 30) {

    nguyenNhan.push(
        "Nhiệt độ nước có xu hướng tăng."
    );

}
  // =========================
// ĐỘ ĐỤC
// =========================

if (doDuc > 750) {

    nguyenNhan.push(
        "Độ đục ở mức rất cao."
    );

}
else if (doDuc > 500) {

    nguyenNhan.push(
        "Độ đục cao, môi trường nước đang suy giảm."
    );

}
else if (doDuc > 250) {

    nguyenNhan.push(
        "Độ đục tăng, cần theo dõi."
    );

}
   // =========================
// ĐỘ MẶN
// =========================

if (doMan < 200) {

    nguyenNhan.push(
        "Độ mặn ước lượng rất thấp."
    );

}
else if (doMan < 600) {

    nguyenNhan.push(
        "Độ mặn ước lượng thấp."
    );

}
else if (doMan < 1100) {

    nguyenNhan.push(
        "Độ mặn ước lượng đang giảm."
    );

}
    // =========================
    // THÊM NGUYÊN NHÂN
    // =========================

    const nguyenNhanBoSung = [

        "Ảnh hưởng nước lũ",
        "Nguy cơ nước bạc",
        "Rong tảo phát triển mạnh",
        "Thức ăn dư thừa tích tụ",
        "Bùn đáy tích tụ",
        "Xuất hiện khí độc tầng đáy",
        "Nắng nóng kéo dài",
        "Mưa lớn liên tục",
        "Thủy triều bất thường",
        "Thiếu lưu thông nước",
        "Ô nhiễm hữu cơ cục bộ",
        "Chất lượng nước suy giảm",
        "Nguy cơ thiếu oxy hòa tan"

    ];

    if (Math.random() > 0.3) {

        nguyenNhan.push(

            nguyenNhanBoSung[
                Math.floor(
                    Math.random() *
                    nguyenNhanBoSung.length
                )
            ]

        );

    }

    // =========================
    // LƯU LỊCH SỬ
    // =========================

    riskHistory.push(risk);

    dataHistory.push({

        nhietDo,
        doDuc,
        doMan,
        doOxy,
        risk

    });

    if (riskHistory.length > 20)
        riskHistory.shift();

    if (dataHistory.length > 20)
        dataHistory.shift();

    chart.data.labels =

        riskHistory.map(

            (item, index) => index + 1

        );

    chart.data.datasets[0].data =

        riskHistory;

    chart.update();

    capNhatBang();

    // =========================
    // PHÂN LOẠI
    // =========================

    let ketQua = "";

    if (risk <= 50) {

    ketQua = "🟢 BÌNH THƯỜNG";

    document.getElementById("den").style.background = "limegreen";

    document.getElementById("textTrangThai").innerHTML =
        "BÌNH THƯỜNG";

}
else if (risk < 70) {

    ketQua = "🟡 CẢNH BÁO";

    document.getElementById("den").style.background = "gold";

    document.getElementById("textTrangThai").innerHTML =
        "CẢNH BÁO";

}
else {

    ketQua = "🔴 NGUY HIỂM";

    document.getElementById("den").style.background = "red";

    document.getElementById("textTrangThai").innerHTML =
        "NGUY HIỂM";

}
// =========================
// KHUYẾN NGHỊ AI
// =========================

let dsKhuyenNghi = [];

if (risk <= 50) {

    dsKhuyenNghi = [

        "Môi trường đang ở mức an toàn.",
        "Tiếp tục duy trì chế độ chăm sóc hiện tại.",
        "Cho ăn theo khẩu phần bình thường.",
        "Theo dõi các chỉ số môi trường định kỳ."

    ];

}
else if (risk < 70) {

    dsKhuyenNghi = [

        "Giảm 10–20% lượng thức ăn.",
        "Kiểm tra chất lượng nước và vệ sinh lồng nuôi.",
        "Theo dõi diễn biến môi trường trong 2–3 giờ tới.",
        "Chuẩn bị phương án xử lý nếu chỉ số Risk tiếp tục tăng."

    ];

}
else {

    dsKhuyenNghi = [

        "Ngừng cho ăn tạm thời.",
        "Nâng lồng nuôi hoặc di chuyển đến vùng nước an toàn nếu cần.",
        "Tăng cường lưu thông nước và kiểm tra tầng đáy.",
        "Triển khai ngay các biện pháp xử lý môi trường."

    ];

}

khuyenNghi = dsKhuyenNghi;
// =========================
// DỰ BÁO
// =========================

let duBao = "";

if (risk <= 50) {

    duBao =
        "Môi trường đang ổn định, các chỉ số dự kiến tiếp tục duy trì trong ngưỡng an toàn nếu điều kiện thời tiết không có biến động lớn.";

}
else if (risk < 70) {

    duBao =
        "Một hoặc nhiều chỉ số môi trường đang có xu hướng bất lợi. Nếu không được theo dõi và xử lý kịp thời, chỉ số Risk có thể tiếp tục tăng trong thời gian tới.";

}
else {

    duBao =
        "Nguy cơ môi trường tiếp tục xấu đi ở mức cao. Nếu không triển khai biện pháp xử lý ngay, tôm hùm có thể bị sốc môi trường, giảm bắt mồi và tăng nguy cơ phát sinh dịch bệnh.";

}

document.getElementById("dubao").innerHTML =
    duBao;
// =========================
// HIỂN THỊ KẾT QUẢ
// =========================

document.getElementById("ketqua").innerHTML =
    ketQua;

document.getElementById("nguyennhan").innerHTML =
    nguyenNhan.join("<br>");

document.getElementById("khuyennghi").innerHTML =
    khuyenNghi.join("<br>");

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
