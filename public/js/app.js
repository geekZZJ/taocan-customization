const state = {
  packages: [],
  currentPackage: null,
  currentImageIndex: 0,
  regions: {},
};

const provinceEl = document.getElementById("province");
const cityEl = document.getElementById("city");
const districtEl = document.getElementById("district");

const views = {
  list: document.getElementById("view-list"),
  detail: document.getElementById("view-detail"),
  form: document.getElementById("view-form"),
  success: document.getElementById("view-success"),
};

const toastEl = document.getElementById("toast");
const packageListEl = document.getElementById("package-list");
const detailCardEl = document.getElementById("detail-card");
const formEl = document.getElementById("claim-form");
const formErrorEl = document.getElementById("form-error");
const stepItems = Array.from(document.querySelectorAll("#step-bar li"));

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.add("hidden"), 2200);
}

function updateSteps(name) {
  const order = ["list", "form", "success"];
  const current = name === "detail" ? "list" : name;
  const currentIndex = order.indexOf(current);
  stepItems.forEach((item, index) => {
    item.classList.toggle("active", index === currentIndex);
    item.classList.toggle("done", index < currentIndex);
  });
}

function showView(name) {
  Object.entries(views).forEach(([key, el]) => {
    el.classList.toggle("hidden", key !== name);
  });

  const titleEl = document.getElementById("hero-title");
  const descEl = document.getElementById("hero-desc");
  if (name === "success") {
    titleEl.textContent = "领取信息已提交";
    descEl.textContent = "同一手机号只能领取一份套餐，如需修改请联系发放人员。";
  } else if (name === "form") {
    titleEl.textContent = "填写收货信息";
    descEl.textContent = "请确认姓名、手机号和地址无误后再提交。";
  } else if (name === "detail") {
    titleEl.textContent = "查看套餐详情";
    descEl.textContent = "确认图片和清单后，再选择这一份套餐。";
  } else {
    titleEl.textContent = "请选择一份套餐";
    descEl.textContent = "提交后不可更改，请先确认套餐内容，再填写收货信息。";
  }

  updateSteps(name);
  window.scrollTo(0, 0);
}

function collageHtml(pkg) {
  if (!pkg.ready || !pkg.images.length) {
    return `<div class="collage pending">套餐图片稍后更新</div>`;
  }
  if (pkg.images.length === 1) {
    return `<div class="collage single"><img src="${pkg.images[0].src}" alt="${pkg.images[0].alt}" /></div>`;
  }
  if (pkg.images.length >= 3) {
    return `
      <div class="collage triple">
        <img src="${pkg.images[0].src}" alt="${pkg.images[0].alt}" />
        <img src="${pkg.images[1].src}" alt="${pkg.images[1].alt}" />
        <img src="${pkg.images[2].src}" alt="${pkg.images[2].alt}" />
      </div>
    `;
  }
  return `
    <div class="collage">
      <img src="${pkg.images[0].src}" alt="${pkg.images[0].alt}" />
      <img src="${pkg.images[1].src}" alt="${pkg.images[1].alt}" />
    </div>
  `;
}

function itemsHtml(pkg) {
  return `<ul class="item-list">${pkg.items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
}

function renderList() {
  packageListEl.innerHTML = state.packages
    .map(
      (pkg) => `
        <article class="package-card ${pkg.ready ? "" : "is-pending"}">
          ${collageHtml(pkg)}
          <div class="package-body">
            <div class="package-head">
              <p class="package-code">${pkg.code}</p>
              <span class="package-tag">${pkg.ready ? "可选" : "即将开放"}</span>
            </div>
            <h2>${pkg.name}</h2>
            <p class="package-summary">${pkg.summary}</p>
            ${itemsHtml(pkg)}
            <div class="card-actions">
              <button class="ghost-btn" type="button" data-detail="${pkg.id}">查看详情</button>
              <button class="primary-btn" type="button" data-select="${pkg.id}" ${pkg.ready ? "" : "disabled"}>
                ${pkg.ready ? "选择此套餐" : "暂未开放"}
              </button>
            </div>
          </div>
        </article>
      `
    )
    .join("");
}

function renderDetail() {
  const pkg = state.currentPackage;
  const image = pkg.images[state.currentImageIndex];
  const gallery = pkg.images.length
    ? `
      <div class="gallery">
        <div class="gallery-stage">
          <img class="gallery-main" src="${image.src}" alt="${image.alt}" />
          <span class="gallery-count">${state.currentImageIndex + 1} / ${pkg.images.length}</span>
        </div>
        <div class="gallery-thumbs">
          ${pkg.images
            .map(
              (item, index) => `
                <button type="button" class="${index === state.currentImageIndex ? "active" : ""}" data-image="${index}">
                  <img src="${item.src}" alt="${item.alt}" />
                </button>
              `
            )
            .join("")}
        </div>
      </div>
    `
    : `<div class="gallery-main placeholder">套餐图片稍后更新</div>`;

  detailCardEl.innerHTML = `
    ${gallery}
    <div class="detail-body">
      <div class="package-head">
        <p class="package-code">${pkg.code}</p>
        <span class="package-tag">${pkg.ready ? "可选" : "即将开放"}</span>
      </div>
      <h2>${pkg.name}</h2>
      <p class="package-summary">${pkg.summary}</p>
      ${pkg.ready ? "" : `<p class="pending-note">该套餐图片还在补充，暂时不能选择。</p>`}
      ${itemsHtml(pkg)}
      <div class="detail-actions">
        <button class="ghost-btn" type="button" data-back="list">再看看</button>
        <button class="primary-btn" type="button" data-select="${pkg.id}" ${pkg.ready ? "" : "disabled"}>
          ${pkg.ready ? "选择此套餐" : "暂未开放"}
        </button>
      </div>
    </div>
  `;
}

function openDetail(id) {
  state.currentPackage = state.packages.find((pkg) => pkg.id === Number(id));
  state.currentImageIndex = 0;
  renderDetail();
  showView("detail");
}

function openForm(id) {
  const pkg = state.packages.find((item) => item.id === Number(id));
  if (!pkg || !pkg.ready) {
    showToast("该套餐暂未开放");
    return;
  }
  state.currentPackage = pkg;
  document.getElementById("form-package-name").textContent = `${pkg.code} · ${pkg.name}`;
  document.getElementById("form-package-items").textContent = pkg.items.join("；");
  formErrorEl.classList.add("hidden");
  showView("form");
}

function renderSuccess(record, duplicated) {
  document.getElementById("success-badge").textContent = duplicated ? "已领取过" : "提交成功";
  document.getElementById("success-info").innerHTML = `
    <div><dt>姓名</dt><dd>${record.name}</dd></div>
    <div><dt>手机号</dt><dd>${record.phone}</dd></div>
    <div><dt>套餐</dt><dd>${record.package_name}</dd></div>
    <div><dt>地址</dt><dd>${record.address}</dd></div>
  `;
  showView("success");
}

function fillSelect(selectEl, options, placeholder) {
  selectEl.innerHTML = [`<option value="">${placeholder}</option>`]
    .concat(options.map((item) => `<option value="${item}">${item}</option>`))
    .join("");
}

function resetCityAndDistrict() {
  fillSelect(cityEl, [], "请选择市");
  fillSelect(districtEl, [], "请选择区");
  cityEl.disabled = true;
  districtEl.disabled = true;
}

function formatRegion(province, city, district) {
  if (city === "市辖区" || city === "县" || city === "省直辖县级行政区划" || city === "自治区直辖县级行政区划") {
    return `${province}${district}`;
  }
  return `${province}${city}${district}`;
}

function getFullAddress() {
  const province = provinceEl.value;
  const city = cityEl.value;
  const district = districtEl.value;
  const detail = document.getElementById("address").value.trim();
  if (!province || !city || !district || !detail) return "";
  return `${formatRegion(province, city, district)}${detail}`;
}

function validateForm() {
  const name = document.getElementById("name").value.trim();
  const phone = document.getElementById("phone").value.replace(/\s+/g, "");
  const detail = document.getElementById("address").value.trim();

  if (name.length < 2) return "请填写真实姓名";
  if (!/^1[3-9]\d{9}$/.test(phone)) return "请填写正确的手机号";
  if (!provinceEl.value || !cityEl.value || !districtEl.value) return "请选择省市区";
  if (detail.length < 4) return "请填写详细收货地址";
  return "";
}

async function submitForm(event) {
  event.preventDefault();
  const error = validateForm();
  if (error) {
    formErrorEl.textContent = error;
    formErrorEl.classList.remove("hidden");
    return;
  }

  const payload = {
    packageId: state.currentPackage.id,
    name: document.getElementById("name").value.trim(),
    phone: document.getElementById("phone").value.replace(/\s+/g, ""),
    address: getFullAddress(),
  };

  const submitBtn = formEl.querySelector("button[type='submit']");
  submitBtn.disabled = true;
  submitBtn.textContent = "提交中...";

  try {
    const response = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      if (data.record) {
        renderSuccess(data.record, true);
        showToast(data.message);
        return;
      }
      throw new Error(data.message || "提交失败");
    }
    localStorage.setItem("taocan-phone", payload.phone);
    renderSuccess(data.record);
  } catch (err) {
    formErrorEl.textContent = err.message || "提交失败，请稍后重试";
    formErrorEl.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "确认提交";
  }
}

async function restorePreviousClaim() {
  const phone = localStorage.getItem("taocan-phone");
  if (!phone) return;
  try {
    const response = await fetch(`/api/submissions/lookup?phone=${encodeURIComponent(phone)}`);
    const data = await response.json();
    if (data.exists) {
      renderSuccess(data.record);
    }
  } catch (_error) {
    // 本地回看失败时仍允许重新进入领取页
  }
}

document.body.addEventListener("click", (event) => {
  const detailId = event.target.closest("[data-detail]")?.dataset.detail;
  const selectId = event.target.closest("[data-select]")?.dataset.select;
  const back = event.target.closest("[data-back]")?.dataset.back;
  const imageIndex = event.target.closest("[data-image]")?.dataset.image;

  if (detailId) openDetail(detailId);
  if (selectId) openForm(selectId);
  if (back === "list") showView("list");
  if (back === "detail") {
    renderDetail();
    showView("detail");
  }
  if (imageIndex !== undefined) {
    state.currentImageIndex = Number(imageIndex);
    renderDetail();
  }
});

formEl.addEventListener("submit", submitForm);

provinceEl.addEventListener("change", () => {
  const province = provinceEl.value;
  resetCityAndDistrict();
  if (!province) return;
  fillSelect(cityEl, Object.keys(state.regions[province] || {}), "请选择市");
  cityEl.disabled = false;
});

cityEl.addEventListener("change", () => {
  const province = provinceEl.value;
  const city = cityEl.value;
  fillSelect(districtEl, [], "请选择区");
  districtEl.disabled = true;
  if (!province || !city) return;
  fillSelect(districtEl, state.regions[province][city] || [], "请选择区");
  districtEl.disabled = false;
});

async function loadRegions() {
  const response = await fetch("/data/regions.json");
  state.regions = await response.json();
  fillSelect(provinceEl, Object.keys(state.regions), "请选择省");
  resetCityAndDistrict();
}

async function init() {
  const response = await fetch("/api/packages");
  const data = await response.json();
  state.packages = data.packages || [];
  renderList();
  await loadRegions();
  await restorePreviousClaim();
}

init().catch(() => showToast("页面加载失败，请刷新重试"));
