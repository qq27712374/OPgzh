# OP排版助手

OP排版助手是用于微信公众号文章编辑器的 Chrome 扩展。可从编辑器左侧选择模板，将标题、编号、引文、代码块等样式直接应用到正文选区。模板收藏与自定义模板保存在当前 Chrome 配置中。

## 下载与安装

当前版本为 **1.8.2**，扩展清单要求 Chrome 116 或更新版本。

| 文件 | 用途 |
| --- | --- |
| [插件安装包](packages/v1.8.2/OP-layout-assistant-v1.8.2.zip) | 手动解压后，选择含有 `manifest.json` 的 `editorial-studio` 文件夹加载 |
| [Windows 一键部署包](packages/v1.8.2/OPgzh-Windows-Deploy-v1.8.2.zip) | 解压并双击 `Install-OPgzh.cmd`，校验安装包、解压扩展并打开 Chrome 扩展管理页 |
| [SHA-256 校验](packages/v1.8.2/SHA256SUMS.txt) | 校验两个下载包 |

首次部署时，在 `chrome://extensions/` 打开「开发者模式」，选择「加载已解压的扩展程序」，然后选择安装程序显示的目录。已从同一目录加载的用户可以在扩展卡片上点击「重新加载」。如果此前从其他目录安装过，并希望保留现有收藏和模板，请更新原加载目录中的文件，再重新加载。更新前保存草稿，重新加载扩展后刷新公众号编辑器。

## 源码

- [扩展源码与 manifest](editorial-studio/)
- [安装与使用说明](editorial-studio/安装与使用.md)
- [Windows 部署脚本](deploy/Install-OPgzh.cmd)

源码可以直接通过 Chrome 的「加载已解压的扩展程序」加载；开发时选择仓库中的 `editorial-studio` 文件夹即可。
