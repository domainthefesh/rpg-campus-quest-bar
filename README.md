# RPG Campus Quest Bar

一个面向校园场景的 RPG 风格任务栏桌面项目。

## 目标

- 固定显示在电脑右上角
- 支持手动创建、编辑、删除任务
- 支持导入课表生成任务
- 支持校园地图上传、标记与保存
- 支持轻量任务模板
- 支持现代工业风与中世纪 RPG 风格切换

## 当前阶段

这是项目初始框架，已经包含：

- 项目文档
- 需求文档
- 架构说明
- Electron 桌面壳
- 任务栏、地图、模板、导入、设置的前端框架

## 结构

```text
outputs/rpg-campus-quest-bar
├─ docs/
├─ src/
└─ package.json
```

## 启动

```bash
npm install
npm start
```

## 下一步建议

已补充：

- [分阶段实现计划](docs/implementation-plan.md)
- [测试验收方法](docs/acceptance.md)
- [Git 仓库创建与提交步骤](docs/repository-setup.md)

下一步建议：

1. 增加任务按今日、逾期、地点聚合
2. 增加更完整的课表导入字段映射
3. 接入正式的 OCR 引擎
4. 补充任务进度、奖励与等级系统
