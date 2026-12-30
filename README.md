# 福利套餐领取页

手机端套餐选择页面。用户扫码进入后，查看套餐图文、选择一份套餐，并填写姓名、手机号和收货地址。同一手机号只能提交一次。

## 本地启动

1. 复制环境变量：

```bash
cp .env.example .env
```

2. 按实际 MySQL 信息修改 `.env`。

3. 安装依赖并启动：

```bash
npm install
npm start
```

4. 浏览器打开 `http://127.0.0.1:3003`。管理后台地址是 `http://127.0.0.1:3003/admin`。

服务启动时会自动创建数据库和 `submissions` 表。

## 套餐四

套餐四图片到位后，把图片放到 `public/images/package4/`，再更新 `packages.js` 里套餐四的 `images`，并将 `ready` 改为 `true`。

## 部署到服务器

1. 把项目上传到服务器。
2. 安装 Node.js 16 及以上版本。
3. 配置 `.env` 中的 MySQL 和管理密码。
4. 执行 `npm install && npm start`。
5. 用 Nginx 把正式域名反代到该服务。
6. 把 `.env` 里的 `PUBLIC_URL` 改成正式链接，后台即可生成二维码。
