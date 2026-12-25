# 智慧校园人脸识别管理系统 · 前端

基于 Vue 3 + Vite + Element Plus + ECharts + Axios 的单页管理后台，配合 `sensenebula-backend`（Spring Boot）使用。

## 技术栈

| 技术 | 版本 | 用途 |
|---|---|---|
| Vue | 3.5.x | 组合式 API 页面开发 |
| Vue Router | 4.x | 登录、角色路由和页面导航 |
| Element Plus | 2.9.x | 表格、表单、弹窗、抽屉、消息提示 |
| ECharts | 5.5.x | 抓拍/告警趋势、分布、排行图 |
| Axios | 1.7.x | REST 请求、JWT 请求头、统一错误处理 |
| Vite | 5.4.x | 开发服务器和生产构建 |

## 运行前准备

先启动后端 `sensenebula-backend`，默认后端端口为 `8080`。

后端默认测试账号（仅课程环境使用，部署后应立即修改）：

```text
admin / Admin@123456     系统管理员
guard / Guard@123456     值班员
viewer / Viewer@123456   保卫处管理者
```

## 启动前端

```bash
cd sensenebula-frontend
npm install
npm run dev
```

开发服务器默认地址：

```text
http://localhost:5173
```

开发环境 `vite.config.js` 已把 `/api` 代理到 `http://127.0.0.1:8080`，因此前端不需要修改后端地址。

## 生产构建

```bash
npm run build
npm run preview
```

构建产物生成在 `dist/`。生产环境建议通过 Nginx 将 `/api` 反向代理到后端，并把 `.env` 中的 `VITE_API_BASE_URL` 设置为网关前缀，例如：

```env
VITE_API_BASE_URL=/api
```

如果你的前端与后端不在同一域名，请同时配置后端的 CORS 允许来源。后端目前只允许 `localhost` 和 `127.0.0.1` 开发源。

## 页面与角色

| 路由 | 页面 | ADMIN | GUARD | VIEWER |
|---|---|---:|---:|---:|
| `/login` | 登录 | ✓ | ✓ | ✓ |
| `/dashboard` | 首页态势 | ✓ | ✓ | ✓ |
| `/statistics` | 统计分析 | ✓ | ✓ | ✓ |
| `/face/captures` | 人脸抓拍 | ✓ | ✓ | - |
| `/alarms`、`/face/alarms` | 告警中心 | ✓ | ✓ | - |
| `/face/libraries` | 人像库 / 人员 | ✓ | - | - |
| `/devices` | 设备管理 | ✓ | - | - |
| `/system/users` | 用户管理 | ✓ | - | - |
| `/system/logs` | 操作日志 | ✓ | - | - |

## 主要页面

- **登录页**：账号密码登录，JWT 存入浏览器本地存储，成功后进入首页。
- **首页态势**：抓拍、告警、待处理、命中率、办结率指标卡；趋势、类型分布、状态分布、通道排行；管理员可见边缘同步面板。
- **统计分析**：按日期范围/通道筛选，导出概览 CSV。
- **人脸抓拍**：按日期、通道、比对结果、姓名/编号、相似度查询；查看原图、人员底图、属性、关联告警；导出当前页 CSV。
- **告警中心**：告警筛选、详情、抓拍图、处置记录时间线；按状态机完成处理/忽略/重新打开。
- **人像库 / 人员**：人像库和人员档案双页签；库/人员增改停用、照片上传、边缘同步、镜像。
- **设备管理**：边缘节点/摄像头、通道配置，通道绑定人脸库和摄像头。
- **用户管理**：系统用户创建、角色查看、启用/停用。
- **操作日志**：按日期、用户、模块、关键词查询审计记录。

## 目录结构

```text
sensenebula-frontend/
├─ src/
│  ├─ api/             # Axios 实例与后端 API 封装
│  ├─ components/      # 布局、图表、详情抽屉、库/人员面板、同步面板
│  ├─ router/          # 路由与角色守卫
│  ├─ stores/          # 登录态/当前用户
│  ├─ styles/          # 全局视觉样式
│  ├─ utils/           # 字典、格式化、CSV、图片 URL、本地存储
│  └─ views/           # 登录、态势、统计、抓拍、告警、库、设备、用户、日志
├─ docs/               # 前端设计文档
├─ vite.config.js      # Vite 代理
├─ package.json
└─ README.md
```

## 设计文档

详细页面、路由、API 映射、组件和测试设计见：

- [前端设计文档.md](docs/前端设计文档.md)
- [前端设计文档.docx](docs/前端设计文档.docx)

## 说明

- 后端图片接口使用 `?token=` 传 JWT；前端只对抓拍图、人员照片两个代理地址这样使用，其他接口统一走 `Authorization: Bearer` 请求头。
- 统计和排行来自本地 MySQL 已同步数据，不是前端直接访问边缘节点。
- 抓拍/告警导出使用浏览器端 CSV 导出，导出当前列表页已加载的数据；后端暂无服务端导出接口。
- 修改人员信息时手机号留空表示不修改；人员照片通过专用上传接口维护。对应的后端 `PersonService` 已做“未传字段保留原值”的兼容处理。
