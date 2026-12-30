const passwordEl = document.getElementById("password");
const errorEl = document.getElementById("admin-error");
const totalEl = document.getElementById("total");
const bodyEl = document.getElementById("record-body");
const urlEl = document.getElementById("public-url");
const qrcodeEl = document.getElementById("qrcode");

function getPassword() {
  return passwordEl.value.trim();
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.toggle("hidden", !message);
}

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function loadRecords() {
  const password = getPassword();
  if (!password) {
    showError("请输入管理密码");
    return;
  }

  const response = await fetch("/api/admin/submissions", {
    headers: { "x-admin-password": password },
  });
  const data = await response.json();
  if (!response.ok) {
    showError(data.message || "读取失败");
    return;
  }

  showError("");
  sessionStorage.setItem("taocan-admin", password);
  totalEl.textContent = `共 ${data.total} 条`;
  bodyEl.innerHTML = data.records.length
    ? data.records
        .map(
          (row) => `
            <tr>
              <td>${row.id}</td>
              <td>${row.name}</td>
              <td>${row.phone}</td>
              <td>${row.package_name}</td>
              <td>${row.address}</td>
              <td>${formatTime(row.created_at)}</td>
            </tr>
          `
        )
        .join("")
    : `<tr><td colspan="6">暂无领取记录</td></tr>`;

  await loadQrcode(password);
}

async function loadQrcode(password) {
  const response = await fetch("/api/admin/qrcode", {
    headers: { "x-admin-password": password },
  });
  const data = await response.json();
  if (!response.ok) return;
  urlEl.textContent = data.url;
  qrcodeEl.innerHTML = data.qrcode ? `<img src="${data.qrcode}" alt="领取链接二维码" width="180" height="180" />` : "";
}

async function exportCsv() {
  const password = getPassword();
  if (!password) {
    showError("请输入管理密码");
    return;
  }
  const response = await fetch("/api/admin/export", {
    headers: { "x-admin-password": password },
  });
  if (!response.ok) {
    const data = await response.json();
    showError(data.message || "导出失败");
    return;
  }
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "taocan-submissions.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

document.getElementById("login-btn").addEventListener("click", loadRecords);
document.getElementById("export-btn").addEventListener("click", exportCsv);

const saved = sessionStorage.getItem("taocan-admin");
if (saved) {
  passwordEl.value = saved;
  loadRecords();
}
