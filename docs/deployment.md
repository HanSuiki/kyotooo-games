# 部署与论坛接入

## 静态部署

`games/kyoto-daily/` 内包含完整的 HTML、JavaScript、CSS 和照片，无需打包、数据库或运行时密钥。

有两种部署方式：

1. 只发布 `games/kyoto-daily/`，游戏位于所选域名根目录。
2. 将 `games/` 作为静态站点根目录，游戏位于 `/kyoto-daily/`。以后可并列增加其他游戏。

站点应使用 HTTPS，正确返回 HTML、JavaScript、CSS、JSON 与 JPEG 的 Content-Type。保留目录内的相对路径和全部署名文件，不能只上传 HTML。若部署在 GitHub Pages 项目路径下，游戏也可从 `/kyotooo-games/kyoto-daily/` 访问；以部署服务返回的真实地址为准。

部署后检查：首次加载、手机触控、照片放大、提示、猜错扣分、完成结算、复制成绩、刷新续玩以及页面内照片署名。浏览器存档按域名隔离，换域名不会自动迁移旧成绩。

当前仓库的 CI 只运行检查，不会部署。合并源码 PR 后，维护者再选定托管服务及正式地址。

## 论坛入口

入口改动单独提交到 `DAVVVVVVVVVVVID/discourse-kuu-theme`。建议设置：

- 开关默认关闭；
- 正式游戏 URL 默认留空；
- 后台填写可公开访问的 HTTPS 地址，再启用入口；
- 桌面侧栏与手机菜单使用同一入口，打开独立网页；
- 上线前验证普通用户与访客均可访问，不需要个人 ChatGPT 账号。

维护者审核主题 PR 后，仍需按论坛现有流程在 Discourse 后台更新组件。源码 PR、主题 PR 的合并都不代表自动上线。
