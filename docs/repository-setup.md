# Git 仓库创建与提交步骤

当前目录需要先初始化为有效 Git 仓库，再提交并推送到远程平台。

## 本地初始化与提交

```powershell
git init
git add .
git commit -m "feat: build multi-window campus quest bar"
```

## 创建 GitHub 仓库并推送

如果已经安装并登录 GitHub CLI：

```powershell
gh repo create rpg-campus-quest-bar --private --source . --remote origin --push
```

如果要创建公开仓库：

```powershell
gh repo create rpg-campus-quest-bar --public --source . --remote origin --push
```

## 手动创建远程仓库后推送

在 GitHub / Gitee / GitLab 创建空仓库后，把仓库地址替换到下面命令：

```powershell
git remote add origin <REMOTE_REPOSITORY_URL>
git branch -M main
git push -u origin main
```

## 注意

- 不建议把 `node_modules` 提交到仓库。
- 当前 `.gitignore` 已忽略 `node_modules`。
- 远程仓库创建需要确认平台、账号、仓库名、公开或私有。
