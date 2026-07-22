# 架构说明

## 总体思路

项目采用桌面壳 + 前端渲染 + 本地持久化的组合。

```mermaid
flowchart LR
  A[Electron Main] --> B[Preload Bridge]
  B --> C[Renderer UI]
  C --> D[Task Store]
  C --> E[Map Module]
  C --> F[Template Module]
  C --> G[Import Module]
  C --> H[Theme Module]
  D --> I[Local JSON State]
  E --> I
  F --> I
  G --> I
```

## 目录职责

- `src/main`：窗口创建、常驻位置、状态读写
- `src/preload`：安全桥接 API
- `src/renderer`：界面、交互、模块化功能
- `docs`：需求、架构、后续演进说明

## 窗口策略

- 默认无边框
- 默认置顶
- 默认贴近屏幕右上角
- 支持最小化与关闭

## 数据流

1. 启动时读取本地 JSON 状态
2. 渲染任务栏与地图/模板/导入模块
3. 用户交互后更新内存状态
4. 状态通过桥接保存到本地

## 模块边界

### 任务模块

负责任务新增、编辑、状态切换、删除与分类展示。

### 模板模块

负责模板的创建、编辑和快速生成任务。

### 地图模块

负责地图上传、标记点、路径点、OCR 结果接入位。

### 导入模块

负责课表文件解析与任务批量生成。

### 主题模块

负责工业风 / RPG 风切换，以及配色变量。

## 后续扩展

- 接入 OCR 引擎
- 增加任务等级成长系统
- 增加地图地点与任务双向联动
- 增加拖拽排序和更复杂的窗口贴边行为
