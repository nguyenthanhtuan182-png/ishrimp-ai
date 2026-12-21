import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getDatabase, ref, onValue, update } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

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
// Website đăng nhập ẩn danh để có thể áp dụng Firebase Rules yêu cầu xác thực.
const webAuthReady = signInAnonymously(auth).catch((error) => {
    console.error("Firebase anonymous authentication failed:", error);
    throw error;
});

const sensorRef = ref(db, "TomHumAI");

onValue(sensorRef, (snapshot) => {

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
});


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
    onValue(ref(db, "TomHumAI/control"), (snapshot) => {
        callback(snapshot.val() || null);
    }, (error) => {
        console.error("Không đọc được trạng thái điều khiển:", error);
    });
};
