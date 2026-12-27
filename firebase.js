import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getDatabase, ref, onValue, update, remove, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyBEFRWCo3dPa9ZDEFJJpGpvVACLod45TDE",
    authDomain: "tomhumai.firebaseapp.com",
    databaseURL: "https://tomhumai-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "tomhumai",
    storageBucket: "tomhumai.firebasestorage.app",
    messagingSenderId: "891810093046",
    appId: "1:891810093046:web:797b7c876da1b5b05159d7"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);
// Chỉ cho phép website truy cập Firebase sau khi đăng nhập bằng Email/Password.
let resolveWebAuth;
const webAuthReady = new Promise((resolve) => { resolveWebAuth = resolve; });
const loginOverlay = document.getElementById("loginOverlay");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginSubmit = document.getElementById("loginSubmit");
const logoutButton = document.getElementById("logoutButton");
const togglePassword = document.getElementById("togglePassword");
const loginPassword = document.getElementById("loginPassword");

// Chỉ đổi kiểu hiển thị của ô mật khẩu; không tác động đến xác thực.
if (togglePassword && loginPassword) {
    togglePassword.addEventListener("click", () => {
        const showPassword = loginPassword.type === "password";
        loginPassword.type = showPassword ? "text" : "password";
        togglePassword.textContent = showPassword ? "🙈" : "👁";
        togglePassword.setAttribute("aria-label", showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu");
        togglePassword.setAttribute("title", showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu");
        togglePassword.setAttribute("aria-pressed", String(showPassword));
    });
}

// Không chấp nhận phiên Anonymous cũ; yêu cầu đăng nhập bằng email và mật khẩu.
onAuthStateChanged(auth, async (user) => {
    if (user && user.isAnonymous) {
        try { await signOut(auth); }
        catch (error) { console.error("Không thể kết thúc phiên Anonymous cũ:", error); }
        if (loginOverlay) loginOverlay.hidden = false;
        return;
    }
    if (user && user.email && !user.isAnonymous) {
        if (loginOverlay) loginOverlay.hidden = true;
        if (logoutButton) logoutButton.hidden = false;
        resolveWebAuth(user);
    } else {
        if (loginOverlay) loginOverlay.hidden = false;
        if (logoutButton) logoutButton.hidden = true;
    }
});

// Đăng xuất khỏi website; tải lại trang để khởi tạo lại các listener Firebase
// sau lần đăng nhập tiếp theo, không làm thay đổi dữ liệu hay logic ứng dụng.
if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "Đang đăng xuất...";
        try {
            await signOut(auth);
            window.location.reload();
        } catch (error) {
            console.error("Đăng xuất Firebase thất bại:", error);
            logoutButton.disabled = false;
            logoutButton.textContent = "Đăng xuất";
            alert("Không thể đăng xuất. Vui lòng thử lại.");
        }
    });
}

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        loginMessage.textContent = "";
        loginSubmit.disabled = true;
        loginSubmit.textContent = "Đang đăng nhập...";
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (error) {
            console.error("Đăng nhập Firebase thất bại:", error);
            const messages = {
                "auth/invalid-credential": "Email hoặc mật khẩu không chính xác.",
                "auth/user-not-found": "Tài khoản không tồn tại.",
                "auth/wrong-password": "Mật khẩu không chính xác.",
                "auth/too-many-requests": "Đăng nhập tạm thời bị hạn chế. Vui lòng thử lại sau.",
                "auth/network-request-failed": "Không kết nối được. Vui lòng kiểm tra Internet."
            };
            loginMessage.textContent = messages[error.code] || "Không đăng nhập được. Vui lòng kiểm tra thông tin và thử lại.";
        } finally {
            loginSubmit.disabled = false;
            loginSubmit.textContent = "Đăng nhập";
        }
    });
}

const sensorRef = ref(db, "TomHumAI");

webAuthReady.then(() => onValue(sensorRef, (snapshot) => {

    const data = snapshot.val();

    // Chỉ xem là có dữ liệu khi ít nhất một cảm biến gửi lên giá trị số hợp lệ.
    const sensorKeys = ["temperature", "turbidity", "tds", "do_simulated"];
    const hasSensorData = !!data && sensorKeys.some((key) =>
        data[key] !== null && data[key] !== undefined &&
        data[key] !== "" && Number.isFinite(Number(data[key]))
    );

    // Không có dữ liệu cảm biến: đưa toàn bộ chỉ số và trạng thái về 0/an toàn.
    if (!hasSensorData) {
        window.nhietDo = 0;
        window.turbidity = 0;
        window.tds = 0;
        window.doSimulated = 0;
        window.risk = 0;
        window.state = "safe";
        capNhatDuLieu();
        return;
    }

    // Trường nào không có dữ liệu hợp lệ thì riêng trường đó hiển thị 0.
    const readSensor = (key) => {
        const value = Number(data[key]);
        return data[key] !== null && data[key] !== undefined && data[key] !== "" && Number.isFinite(value)
            ? value : 0;
    };

    window.nhietDo = readSensor("temperature");
    window.turbidity = readSensor("turbidity");
    window.tds = readSensor("tds");
    window.doSimulated = readSensor("do_simulated");
    window.risk = Number.isFinite(Number(data.risk)) ? Number(data.risk) : 0;
    window.state = String(data.state || "safe");

    // Cập nhật đồng bộ giá trị, đơn vị và vị trí các vạch chỉ báo.
    capNhatDuLieu();
}));


// ===============================
// LỊCH SỬ CẢM BIẾN - NHÁNH RIÊNG TomHumAI/history
// Chỉ đọc dữ liệu lịch sử, không ghi hoặc thay đổi telemetry/control.
// ===============================
window.langNgheLichSuCamBien = function (callback) {
    webAuthReady.then(() => {
        onValue(ref(db, "TomHumAI/history"), (snapshot) => {
            const data = snapshot.val() || {};
            // Firmware lưu record_3 là mới nhất, tiếp theo record_2 và record_1.
            const records = ["record_3", "record_2", "record_1"]
                .map((key) => data[key])
                .filter((item) => item && typeof item === "object")
                .map((item) => ({
                    temperature: Number(item.temperature) || 0,
                    turbidity: Number(item.turbidity) || 0,
                    tds: Number(item.tds) || 0,
                    do_simulated: Number(item.do_simulated) || 0,
                    risk: Number(item.risk) || 0,
                    state: String(item.state || "safe"),
                    timestamp: Number(item.timestamp) || 0
                }));
            callback(records);
        }, (error) => {
            console.error("Không đọc được lịch sử cảm biến Firebase:", error);
            callback([]);
        });
    }).catch((error) => {
        console.error("Firebase chưa xác thực được để đọc lịch sử:", error);
        callback([]);
    });
};


// ===============================
// LỊCH SỬ PHÂN TÍCH MÔI TRƯỜNG - NHÁNH RIÊNG
// Lưu 5 lần người dùng chủ động nhấn "Phân tích môi trường".
// Không can thiệp telemetry, lịch sử cảm biến hoặc nhánh control.
// Firebase: TomHumAI/analysisHistory
// ===============================
window.luuLichSuPhanTich = async function (analysis) {
    try {
        await webAuthReady;
        const historyRef = ref(db, "TomHumAI/analysisHistory");
        const result = await runTransaction(historyRef, (current) => {
            const old = current && typeof current === "object" ? current : {};
            return {
                record_1: { ...analysis, timestamp: Date.now() },
                record_2: old.record_1 || null,
                record_3: old.record_2 || null,
                record_4: old.record_3 || null,
                record_5: old.record_4 || null
            };
        });
        return result.committed;
    } catch (error) {
        console.error("Không lưu được lịch sử phân tích môi trường:", error);
        return false;
    }
};

window.langNgheLichSuPhanTich = function (callback) {
    webAuthReady.then(() => {
        onValue(ref(db, "TomHumAI/analysisHistory"), (snapshot) => {
            const data = snapshot.val() || {};
            const records = ["record_1", "record_2", "record_3", "record_4", "record_5"]
                .map((key) => data[key])
                .filter((item) => item && typeof item === "object")
                .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
            callback(records);
        }, (error) => {
            console.error("Không đọc được lịch sử phân tích Firebase:", error);
            callback([]);
        });
    }).catch((error) => {
        console.error("Firebase chưa xác thực được để đọc lịch sử phân tích:", error);
        callback([]);
    });
};


// GỬI LỆNH ĐIỀU KHIỂN THIẾT BỊ - chỉ cập nhật nhánh control,
// không ghi đè dữ liệu cảm biến hiện có.
window.guiLenhThietBi = async function (commands) {
    try {
        await webAuthReady;
        await update(ref(db, "TomHumAI/control"), commands);
        return true;
    } catch (error) {
        console.error("Không gửi được lệnh điều khiển Firebase:", error);
        alert("Không gửi được lệnh điều khiển. Vui lòng kiểm tra kết nối Firebase.");
        return false;
    }
};

window.langNgheLenhThietBi = function (callback) {
    webAuthReady.then(() => {
        onValue(ref(db, "TomHumAI/control"), (snapshot) => {
            callback(snapshot.val() || null);
        }, (error) => {
            console.error("Không đọc được trạng thái điều khiển:", error);
        });
    });
};


// ===============================
// QUẢN LÝ NHIỀU VÙNG NUÔI - NHÁNH FIREBASE RIÊNG
// Không thay đổi telemetry TomHumAI hoặc lệnh TomHumAI/control.
// Dữ liệu mới: TomHumAI/farmMap/locations/{id}
// Vị trí đơn cũ: TomHumAI/farmMap/location (được giữ và hiển thị dạng legacy).
// ===============================
window.luuVungNuoi = async function (id, locationData) {
    try {
        await webAuthReady;
        const farmId = id || `farm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const farmData = {
            name: String(locationData.name).trim(),
            latitude: Number(locationData.latitude),
            longitude: Number(locationData.longitude),
            updatedAt: Date.now()
        };
        if (farmId === "legacy") {
            // Chuyển vùng nuôi đơn hiện có sang danh sách mà không làm mất dữ liệu.
            await update(ref(db, "TomHumAI/farmMap"), {
                "locations/legacy": farmData,
                location: null
            });
        } else {
            await update(ref(db, `TomHumAI/farmMap/locations/${farmId}`), farmData);
        }
        return farmId;
    } catch (error) {
        console.error("Không lưu được vùng nuôi:", error);
        throw error;
    }
};

window.xoaVungNuoi = async function (id) {
    try {
        await webAuthReady;
        if (id === "legacy") {
            await remove(ref(db, "TomHumAI/farmMap/location"));
        } else {
            await remove(ref(db, `TomHumAI/farmMap/locations/${id}`));
        }
        return true;
    } catch (error) {
        console.error("Không xóa được vùng nuôi:", error);
        throw error;
    }
};

window.langNgheDanhSachVungNuoi = function (callback) {
    webAuthReady.then(() => {
        onValue(ref(db, "TomHumAI/farmMap"), (snapshot) => {
            const data = snapshot.val() || {};
            const farms = { ...(data.locations || {}) };
            // Giữ tương thích với vùng Phú Mỹ đã lưu ở phiên bản bản đồ trước.
            if (data.location && !farms.legacy) farms.legacy = data.location;
            callback(farms);
        }, (error) => {
            console.error("Không đọc được danh sách vùng nuôi:", error);
            callback({});
        });
    });
};
