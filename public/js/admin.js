const passwordEl = document.getElementById("password");
const errorEl = document.getElementById("admin-error");
const totalEl = document.getElementById("total");
const bodyEl = document.getElementById("record-body");
const urlEl = document.getElementById("public-url");
const qrcodeEl = document.getElementById("qrcode");
const downloadQrBtn = document.getElementById("download-qr-btn");
let qrPoster = {
  title: "成都铁路公安局成都公安处2027年元旦成都铁路公安处退休老同志慰问品",
  qrcode: "",
};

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
  qrPoster = {
    title: data.title || qrPoster.title,
    qrcode: data.qrcode || "",
  };
  qrcodeEl.innerHTML = data.qrcode
    ? `
      <div class="qr-poster">
        <h3>${qrPoster.title}</h3>
        <img src="${data.qrcode}" alt="领取链接二维码" />
      </div>
    `
    : "";
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let current = "";
  for (const char of text) {
    const next = current + char;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = char;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function downloadQrPoster() {
  if (!qrPoster.qrcode) {
    showError("请先登录并生成二维码");
    return;
  }

  const image = new Image();
  image.src = qrPoster.qrcode;
  await image.decode();

  const canvas = document.createElement("canvas");
  const width = 720;
  const padding = 48;
  canvas.width = width;
  const ctx = canvas.getContext("2d");
  ctx.font = "bold 32px 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', sans-serif";
  const lines = wrapText(ctx, qrPoster.title, width - padding * 2);
  const titleHeight = lines.length * 44;
  const qrSize = 420;
  canvas.height = padding + titleHeight + 28 + qrSize + padding;

  ctx.fillStyle = "#fffdf9";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#2a241d";
  ctx.textAlign = "center";
  ctx.font = "bold 32px 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', sans-serif";
  lines.forEach((line, index) => {
    ctx.fillText(line, width / 2, padding + 32 + index * 44);
  });
  ctx.drawImage(image, (width - qrSize) / 2, padding + titleHeight + 28, qrSize, qrSize);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "慰问品领取二维码.png";
  link.click();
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
downloadQrBtn.addEventListener("click", downloadQrPoster);

const saved = sessionStorage.getItem("taocan-admin");
if (saved) {
  passwordEl.value = saved;
  loadRecords();
}
