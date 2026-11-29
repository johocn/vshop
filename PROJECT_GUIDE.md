# 项目文档入口

本仓库包含 C 端商城 `vshop` 与运营后台 `web-admin`，完整开发文档在 mono 工作区：

- 文档总览：`../docs/README.md`
- 电商项目入口：`../docs/projects/vendure/README.md`

必读篇目：

- `../docs/projects/vendure/04-frontend.md`：C 端启动流程、租户解析、模板体系、请求层、构建
- `../docs/projects/vendure/05-web-admin.md`：后台路由守卫、菜单权限、API 层、`/guanli/` 部署
- `../docs/projects/vendure/06-dev-workflow-and-deploy.md`：本地联调、环境变量、发布
- `../docs/projects/vendure/08-dev-checklist.md`：开发与发布检查清单

常用命令：

```powershell
# C 端
cd d:\zhao\vshop
npm install
npm run dev:h5

# 运营后台
cd d:\zhao\vshop\web-admin
npm install
npm run dev:h5
```

发布 lindabang 必须使用 `npm run build:h5:lindabang`，构建后会校验 API 域名。
