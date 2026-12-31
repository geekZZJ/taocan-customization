require("dotenv").config();

const path = require("path");
const express = require("express");
const mysql = require("mysql2/promise");
const QRCode = require("qrcode");
const ExcelJS = require("exceljs");
const { packages, getPackageById } = require("./packages");

const app = express();
const PORT = Number(process.env.PORT || 3003);

app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));

let pool = null;

function mysqlConfig() {
  return {
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "taocan",
    waitForConnections: true,
    connectionLimit: 10,
    charset: "utf8mb4",
  };
}

async function initDatabase() {
  const config = mysqlConfig();
  const bootstrap = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    charset: "utf8mb4",
  });

  await bootstrap.query(
    `CREATE DATABASE IF NOT EXISTS \`${config.database}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrap.end();

  pool = mysql.createPool(config);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS submissions (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(50) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      address VARCHAR(255) NOT NULL,
      package_id TINYINT UNSIGNED NOT NULL,
      package_name VARCHAR(100) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uk_phone (phone)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

function normalizePhone(phone) {
  return String(phone || "").replace(/\s+/g, "");
}

function validatePayload(body) {
  const name = String(body.name || "").trim();
  const phone = normalizePhone(body.phone);
  const address = String(body.address || "").trim();
  const selected = getPackageById(body.packageId);

  if (!selected) {
    return { error: "请选择一个套餐" };
  }
  if (!selected.ready) {
    return { error: "该套餐图片尚未更新，暂不可选" };
  }
  if (name.length < 2 || name.length > 20) {
    return { error: "请填写真实姓名" };
  }
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    return { error: "请填写正确的手机号" };
  }
  if (address.length < 8 || address.length > 200) {
    return { error: "请填写完整收货地址" };
  }

  return { name, phone, address, selected };
}

function requireAdmin(req, res, next) {
  const password = process.env.ADMIN_PASSWORD || "";
  const provided = req.get("x-admin-password") || req.query.password || "";
  if (!password || provided !== password) {
    return res.status(401).json({ ok: false, message: "管理密码不正确" });
  }
  next();
}

app.get("/api/packages", (_req, res) => {
  res.json({ ok: true, packages });
});

app.get("/api/submissions/lookup", async (req, res) => {
  try {
    const phone = normalizePhone(req.query.phone);
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ ok: false, message: "请填写正确的手机号" });
    }
    const [rows] = await pool.query(
      "SELECT name, phone, address, package_id, package_name, created_at FROM submissions WHERE phone = ? LIMIT 1",
      [phone]
    );
    if (!rows.length) {
      return res.json({ ok: true, exists: false });
    }
    res.json({ ok: true, exists: true, record: rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "查询失败，请稍后重试" });
  }
});

app.post("/api/submissions", async (req, res) => {
  const parsed = validatePayload(req.body || {});
  if (parsed.error) {
    return res.status(400).json({ ok: false, message: parsed.error });
  }

  try {
    await pool.query(
      "INSERT INTO submissions (name, phone, address, package_id, package_name) VALUES (?, ?, ?, ?, ?)",
      [parsed.name, parsed.phone, parsed.address, parsed.selected.id, parsed.selected.name]
    );
    res.json({
      ok: true,
      record: {
        name: parsed.name,
        phone: parsed.phone,
        address: parsed.address,
        package_id: parsed.selected.id,
        package_name: parsed.selected.name,
      },
    });
  } catch (error) {
    if (error && error.code === "ER_DUP_ENTRY") {
      const [rows] = await pool.query(
        "SELECT name, phone, address, package_id, package_name, created_at FROM submissions WHERE phone = ? LIMIT 1",
        [parsed.phone]
      );
      return res.status(409).json({
        ok: false,
        message: "该手机号已经领取过套餐，每人限选一份",
        record: rows[0] || null,
      });
    }
    console.error(error);
    res.status(500).json({ ok: false, message: "提交失败，请稍后重试" });
  }
});

app.get("/api/admin/submissions", requireAdmin, async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, phone, address, package_id, package_name, created_at FROM submissions ORDER BY id DESC"
    );
    res.json({ ok: true, total: rows.length, records: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "读取记录失败" });
  }
});

function formatExportTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value || "");
  const pad = (num) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function toExportRow(row) {
  const selected = getPackageById(row.package_id);
  return {
    id: row.id,
    createdAt: formatExportTime(row.created_at),
    packageCode: selected ? selected.code : row.package_name,
    name: row.name,
    phone: row.phone,
    address: row.address,
    source: "手机扫码填写",
  };
}

function addExportSheet(workbook, sheetName, rows) {
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = [
    { header: "记录编号", key: "id", width: 12 },
    { header: "填表时间", key: "createdAt", width: 22 },
    { header: "套餐选择", key: "packageCode", width: 12 },
    { header: "姓名", key: "name", width: 12 },
    { header: "联系方式", key: "phone", width: 16 },
    { header: "收货地址", key: "address", width: 48 },
    { header: "来源", key: "source", width: 16 },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: 7 },
  };
  rows.forEach((row) => sheet.addRow(row));
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

app.get("/api/admin/export", requireAdmin, async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, phone, address, package_id, package_name, created_at FROM submissions ORDER BY id ASC"
    );
    const exportRows = rows.map(toExportRow);
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "taocan-link";

    packages.forEach((pkg) => {
      const packageRows = exportRows.filter((row) => row.packageCode === pkg.code);
      addExportSheet(workbook, `${pkg.code} ${packageRows.length}人`, packageRows);
    });
    addExportSheet(workbook, `总表 ${exportRows.length}人`, exportRows);

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", "attachment; filename=taocan-submissions.xlsx");
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "导出失败" });
  }
});

app.get("/api/admin/qrcode", requireAdmin, async (req, res) => {
  try {
    const publicUrl = process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;
    const qrcode = await QRCode.toDataURL(publicUrl, {
      width: 360,
      margin: 1,
    });
    res.json({
      ok: true,
      url: publicUrl,
      qrcode,
      title: "成都铁路公安局成都公安处2027年元旦成都铁路公安处退休老同志慰问品",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "二维码生成失败" });
  }
});

app.get("/admin", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

async function start() {
  try {
    await initDatabase();
    console.log("MySQL 已连接，数据表已就绪");
  } catch (error) {
    console.error("MySQL 连接失败，请检查 .env 中的数据库配置");
    console.error(error.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`套餐领取页已启动: http://127.0.0.1:${PORT}`);
  });
}

start();
